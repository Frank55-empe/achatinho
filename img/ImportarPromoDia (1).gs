/* Rode UMA vez: copia os PromoDia que estavam fixos no HTML para a aba Produtos.
   Depois pode apagar este arquivo. Links que já existem são ignorados. */
function importarPromoDia() {
  const ITENS = [
 {
  "nome": "Kit Mini Umidificador Difusor Aromatizador Egg + 5 Essências",
  "preco": "R$ 39,99",
  "emoji": "💨",
  "imagem": "img/promodia-01.jpg",
  "link": "https://s.shopee.com.br/4fyXL5o1Vy"
 },
 {
  "nome": "Mini Liquidificador Portátil USB 380ml, 6 lâminas",
  "preco": "R$ 26,99",
  "emoji": "🥤",
  "imagem": "img/promodia-02.jpg",
  "link": "https://s.shopee.com.br/9pgdUclUNz"
 },
 {
  "nome": "Relógio Inteligente com chamada Bluetooth e carregamento sem fio",
  "preco": "R$ 48,99",
  "emoji": "⌚",
  "imagem": "img/promodia-03.jpg",
  "link": "https://s.shopee.com.br/6fjbipsKyG"
 },
 {
  "nome": "Caixa de Som Bluetooth Portátil RGB à prova d'água IPX7",
  "preco": "R$ 31,99",
  "emoji": "🔊",
  "imagem": "img/promodia-04.jpg",
  "link": "https://s.shopee.com.br/6AnL7xB21b"
 },
 {
  "nome": "Aspirador de Pó Portátil Sem Fio Recarregável 21V",
  "preco": "R$ 79,90",
  "emoji": "🧹",
  "imagem": "img/promodia-05.jpg",
  "link": "https://s.shopee.com.br/9pgdUjIOu1"
 },
 {
  "nome": "Chaleira Elétrica Inox 1,8 litros",
  "preco": "R$ 37,99",
  "emoji": "🫖",
  "imagem": "img/promodia-06.jpg",
  "link": "https://s.shopee.com.br/W8yNbiKCc"
 },
 {
  "nome": "Frigideira Cerâmica Antiaderente para Indução/Gás",
  "preco": "R$ 53,97",
  "emoji": "🍳",
  "imagem": "img/promodia-07.jpg",
  "link": "https://s.shopee.com.br/5Aunwg0hU0"
 },
 {
  "nome": "Câmera de Segurança Wi-Fi V360 Encaixe Lâmpada Full HD",
  "preco": "R$ 58,99",
  "emoji": "📷",
  "imagem": "img/promodia-08.jpg",
  "link": "https://s.shopee.com.br/115Ey7CvEr"
 },
 {
  "nome": "Balança Corporal Inteligente com Bioimpedância e App até 180kg",
  "preco": "R$ 34,98",
  "emoji": "⚖️",
  "imagem": "img/promodia-09.jpg",
  "link": "https://s.shopee.com.br/70MS7GmmVB"
 },
 {
  "nome": "Mop Giratório com Cesto em Inox, 2 Refis e Cabo 140cm",
  "preco": "R$ 59,90",
  "emoji": "🪣",
  "imagem": "img/promodia-10.jpg",
  "link": "https://s.shopee.com.br/8fUg6jEo4g"
 },
 {
  "nome": "Irrigador Bucal Portátil Jato de Água",
  "preco": "R$ 20,50",
  "emoji": "🦷",
  "imagem": "img/promodia-11.jpg",
  "link": "https://s.shopee.com.br/8Krpi9JfS2"
 },
 {
  "nome": "Escova de Limpeza Elétrica Ajustável 9 em 1 Recarregável",
  "preco": "R$ 67,99",
  "emoji": "🪥",
  "imagem": "img/promodia-12.jpg",
  "link": "https://s.shopee.com.br/8KrpiWNZmh"
 }
];
  const sh = SpreadsheetApp.openById('1focuiVL2_WFDQ0P8yileemDf0JwM0HPoKE9XNFTW4Vo').getSheetByName('Produtos');
  const dados = sh.getDataRange().getDisplayValues();
  const cab = dados[0].map(c => String(c).trim().toLowerCase());
  const iLink = cab.indexOf('link'), iId = cab.indexOf('id');
  const existentes = new Set(dados.slice(1).map(l => l[iLink].trim()));
  let id = Math.max(0, ...dados.slice(1).map(l => Number(l[iId]) || 0));

  const novas = ITENS.filter(p => !existentes.has(p.link)).map(p => {
    const item = Object.assign({ id: ++id, ativo: 'SIM', plataforma: 'Shopee', perfil: 'promodia' }, p);
    return cab.map(c => item[c] !== undefined ? item[c] : '');
  });
  if (novas.length) sh.getRange(sh.getLastRow() + 1, 1, novas.length, cab.length).setValues(novas);
  SpreadsheetApp.flush();
  Logger.log(novas.length + ' produtos adicionados.');
}
