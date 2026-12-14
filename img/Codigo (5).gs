/* ================= CONFIG ================= */
const CFG = {
  aba: 'Produtos',
  col: { id: 1, ativo: 2, plataforma: 3, nome: 4, categoria: 5, emoji: 6,
         imagem: 7, preco: 8, precoAntigo: 9, desconto: 10, nota: 11,
         avaliacoes: 12, link: 13 }
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
           '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const SCRAPER_KEY = ''; // opcional: chave da ScraperAPI p/ Shopee e Shein

/* ================= MENU ================= */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Preencher')
    .addItem('Preencher linha selecionada', 'preencherSelecionada')
    .addItem('Reprocessar todas as linhas', 'reprocessarTudo')
    .addToUi();
}

function preencherSelecionada() {
  const sh = SpreadsheetApp.getActiveSheet();
  const r = sh.getActiveRange().getRow();
  const url = String(sh.getRange(r, CFG.col.link).getValue() || '').trim();
  if (!/^https?:\/\//i.test(url)) throw new Error('Coluna link (M) vazia na linha ' + r);
  preencherLinha(sh, r, url);
  SpreadsheetApp.getActive().toast('Linha ' + r + ' preenchida.');
}

function reprocessarTudo() {
  const sh = SpreadsheetApp.getActiveSheet();
  for (let r = 2; r <= sh.getLastRow(); r++) {
    const url = String(sh.getRange(r, CFG.col.link).getValue() || '').trim();
    if (!/^https?:\/\//i.test(url)) continue;
    preencherLinha(sh, r, url);
    Utilities.sleep(500);
  }
}

/* ====== GATILHO: dispara ao colar o link na coluna M ====== */
function aoEditar(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== CFG.aba) return;
  if (e.range.getColumn() !== CFG.col.link) return;
  const r = e.range.getRow();
  if (r < 2) return;
  const url = String(e.range.getValue() || '').trim();
  if (!/^https?:\/\//i.test(url)) return;
  preencherLinha(sh, r, url);
}

/* ================= PREENCHIMENTO ================= */
function preencherLinha(sh, r, url) {
  const d = extrair(url);
  const put = (c, v) => { if (v !== '' && v !== null && v !== undefined) sh.getRange(r, c).setValue(v); };
  put(CFG.col.plataforma, d.plataforma);
  put(CFG.col.nome, d.nome);
  put(CFG.col.imagem, d.imagem);
  put(CFG.col.preco, d.preco);
  put(CFG.col.precoAntigo, d.precoAntigo);
  put(CFG.col.desconto, d.desconto);
  put(CFG.col.nota, d.nota);
  put(CFG.col.avaliacoes, d.avaliacoes);
  if (!sh.getRange(r, CFG.col.id).getValue()) sh.getRange(r, CFG.col.id).setValue(r - 1);
  if (!sh.getRange(r, CFG.col.ativo).getValue()) sh.getRange(r, CFG.col.ativo).setValue('sim');
  if (d.pendente) {
    sh.getRange(r, CFG.col.nome)
      .setNote('Automático parcial (' + d.plataforma + '): completo nome, preço e imagem manualmente.');
  } else {
    sh.getRange(r, CFG.col.nome).clearNote();
  }
}

/* ================= EXTRAÇÃO ================= */
function extrair(url) {
  const out = { plataforma: detectar(url), nome: '', imagem: '', preco: '',
                precoAntigo: '', desconto: '', nota: '', avaliacoes: '', pendente: false };
  let resp;
  try { resp = buscar(url); } catch (err) { out.pendente = true; return out; }
  const html = resp.getContentText() || '';

  const ld = produtoLd(html);
  if (ld) {
    out.nome = limpar(ld.name || '');
    out.imagem = Array.isArray(ld.image) ? ld.image[0] : (ld.image || '');
    const off = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
    if (off) out.preco = numero(off.price || off.lowPrice || '');
    if (ld.aggregateRating) {
      out.nota = numero(ld.aggregateRating.ratingValue || '');
      out.avaliacoes = numero(ld.aggregateRating.reviewCount || ld.aggregateRating.ratingCount || '');
    }
  }

  if (out.plataforma === 'Amazon') {
    if (!out.nome) {
      const m = html.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/i);
      if (m) out.nome = limpar(m[1]);
    }
    if (!out.preco) {
      const m = html.match(/class="a-offscreen">R\$\s*([\d.,]+)</i);
      if (m) out.preco = numero(m[1]);
    }
  }

  const valores = [...html.matchAll(/R\$\s*(?:&nbsp;)?\s*([\d.]{1,9},\d{2})/g)]
    .map(m => numero(m[1])).filter(v => v);
  if (!out.preco && valores.length) out.preco = valores[0];
  if (!out.precoAntigo && valores.length > 1) {
    const maior = Math.max(...valores.slice(0, 5));
    const menor = Math.min(...valores.slice(0, 5));
    if (maior > menor) { out.precoAntigo = maior; out.preco = menor; }
  }
  if (out.preco && out.precoAntigo && !out.desconto) {
    out.desconto = Math.round((1 - out.preco / out.precoAntigo) * 100) + '%';
  }

  if (!out.nome || !out.preco) out.pendente = true;
  return out;
}

function buscar(url) {
  if (SCRAPER_KEY && /shopee|shein/i.test(url)) {
    return UrlFetchApp.fetch(
      'https://api.scraperapi.com/?api_key=' + SCRAPER_KEY + '&render=true&url=' + encodeURIComponent(url),
      { muteHttpExceptions: true }
    );
  }
  let alvo = url;
  for (let i = 0; i < 5; i++) {
    const r = UrlFetchApp.fetch(alvo, {
      followRedirects: false, muteHttpExceptions: true,
      headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }
    });
    const code = r.getResponseCode();
    const loc = r.getHeaders()['Location'] || r.getHeaders()['location'];
    if (code >= 300 && code < 400 && loc) { alvo = loc; continue; }
    return r;
  }
  return UrlFetchApp.fetch(alvo, { muteHttpExceptions: true, headers: { 'User-Agent': UA } });
}

function detectar(url) {
  const u = url.toLowerCase();
  if (u.includes('shopee')) return 'Shopee';
  if (u.includes('mercadolivre') || u.includes('mercadolibre')) return 'Mercado Livre';
  if (u.includes('amazon') || u.includes('amzn.to')) return 'Amazon';
  if (u.includes('shein')) return 'Shein';
  return 'Outra';
}

function produtoLd(html) {
  const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m, nodes = [];
  while ((m = re.exec(html))) {
    try {
      const j = JSON.parse(m[1].trim());
      nodes = nodes.concat(Array.isArray(j) ? j : [j]);
    } catch (err) {}
  }
  for (const n of nodes) {
    const list = n['@graph'] ? n['@graph'] : [n];
    for (const x of list) if (x && x['@type'] === 'Product') return x;
  }
  return null;
}

function limpar(s) { return String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }

function numero(v) {
  if (typeof v === 'number') return v;
  const s = String(v).replace(/[^\d,.-]/g, '');
  if (!s) return '';
  return parseFloat(s.indexOf(',') > s.lastIndexOf('.')
    ? s.replace(/\./g, '').replace(',', '.') : s);
}
