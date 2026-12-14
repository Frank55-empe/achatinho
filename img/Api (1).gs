/* Entrega os produtos da planilha para a página (JSON ou JSONP) */
const API_PLANILHA_ID = '1focuiVL2_WFDQ0P8yileemDf0JwM0HPoKE9XNFTW4Vo';
const API_ABA = 'Produtos';
const API_CAMPOS = ['id', 'ativo', 'plataforma', 'nome', 'categoria', 'emoji', 'imagem',
  'preco', 'preco_antigo', 'desconto', 'nota', 'avaliacoes', 'link', 'perfil'];

function doGet(e) {
  let saida;
  try {
    saida = { ok: true, produtos: apiLerProdutos_() };
  } catch (err) {
    saida = { ok: false, erro: String(err) };
  }
  const json = JSON.stringify(saida);
  const cb = e && e.parameter && e.parameter.callback;
  if (cb && /^[A-Za-z_]\w{0,60}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function apiLerProdutos_() {
  const sh = SpreadsheetApp.openById(API_PLANILHA_ID).getSheetByName(API_ABA);
  if (!sh) throw new Error('Aba "' + API_ABA + '" não encontrada');
  const dados = sh.getDataRange().getDisplayValues();
  const cab = dados.shift().map(c => String(c).trim().toLowerCase());

  return dados.map(linha => {
    const p = {};
    API_CAMPOS.forEach(c => {
      const i = cab.indexOf(c);
      if (i > -1) p[c] = linha[i];
    });
    return p;
  }).filter(p => p.link && p.nome && !/^(nao|não)$/i.test(String(p.ativo).trim()));
}
