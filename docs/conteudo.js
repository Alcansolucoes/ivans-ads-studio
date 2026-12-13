// ---------- Página da marca: pesquisar, planejar, produzir, publicar ----------
(() => {
const guardado = (k, padrao) => { try { return JSON.parse(ler(k)) ?? padrao; } catch { return padrao; } };
let palavras = guardado('seo_palavras', []), partes = guardado('seo_partes', []), pagina = guardado('seo_pagina', null);
const salvarTudo = () => { gravar('seo_palavras', JSON.stringify(palavras)); gravar('seo_partes', JSON.stringify(partes)); gravar('seo_pagina', JSON.stringify(pagina)); };
['seo-assunto','seo-freq','seo-verificacao','gh-repo','gh-site','gh-token'].forEach(id => {
  const v = ler('ads_' + id); if (v !== null) $(id).value = v;
  $(id).addEventListener('input', () => gravar('ads_' + id, $(id).value));
});
$('seo-aprovar').checked = ler('seo_aprovar') !== 'nao';
$('seo-aprovar').onchange = () => {
  if (!$('seo-aprovar').checked && !confirm('Sem revisão, a página vai ao ar assim que for escrito. A IA pode errar. Desligar a revisão?')) $('seo-aprovar').checked = true;
  gravar('seo_aprovar', $('seo-aprovar').checked ? 'sim' : 'nao');
};
const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const br = d => d.split('-').reverse().join('/');
const slugar = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const el = (tag, texto, classe) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };

const COTA = 'sua chave da API está sem cota. A assinatura do app Gemini não vale para a chave: ative o faturamento no Google AI Studio ou tente amanhã.';
let semBusca = false;
async function gemini(prompt, comBusca) {
  const chave = $('chave').value.trim();
  if (!chave) throw new Error('Cole sua chave do Gemini na aba Início.');
  const chamar = async busca => {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent($('modelo').value.trim())}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }],
        ...(busca ? { tools: [{ google_search: {} }] } : { generationConfig: { responseMimeType: 'application/json' } }) })
    });
    return { r, j: await r.json() };
  };
  let { r, j } = await chamar(comBusca);
  // Sem cota para consultar o Google, tenta de novo sem a consulta
  semBusca = comBusca && r.status === 429;
  if (semBusca) ({ r, j } = await chamar(false));
  if (r.status === 429) throw new Error(COTA);
  if (!r.ok) throw new Error(j.error?.message || r.status);
  const t = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  const ini = t.indexOf('{'), fim = t.lastIndexOf('}');
  if (ini < 0 || fim < 0) throw new Error('Resposta inesperada do Gemini. Tente de novo.');
  return JSON.parse(t.slice(ini, fim + 1));
}
async function ocupado(botao, aviso, texto, acao) {
  botao.disabled = true; $(aviso).textContent = texto;
  try { $(aviso).textContent = (await acao()) || ''; }
  catch (e) { $(aviso).textContent = 'Erro: ' + e.message; }
  finally { botao.disabled = false; }
}
const negocio = () => `Barbearia: ${$('barbearia').value}. Endereço: ${$('local').value}. Serviço em foco: ${$('seo-assunto').value || $('servico').value}.`;

// 01 Pesquisar
function renderPalavras() {
  $('seo-palavras').replaceChildren(...palavras.map(p => {
    const l = el('label', '', 'marca'), c = el('input'), d = el('span');
    c.type = 'checkbox'; c.checked = p.marcada;
    c.onchange = () => { p.marcada = c.checked; salvarTudo(); };
    d.append(el('b', p.termo), el('small', ` ${p.intencao} · ${p.onde}`));
    l.append(c, d); return l;
  }));
}
$('seo-pesquisar').onclick = () => ocupado($('seo-pesquisar'), 'seo-estado1', 'Pesquisando…', async () => {
  const j = await gemini(`Você é especialista em SEO local. ${negocio()}
Foco: fortalecer e tornar conhecida esta marca na região. Sugira 12 palavras-chave em português do Brasil que um cliente local digitaria no Google ou perguntaria a uma IA (inclua perguntas).
Responda somente JSON: {"palavras":[{"termo":"","intencao":"informar|comparar|agendar","onde":"Google|IA|Google e IA"}]}. Não invente volumes de busca.`, $('seo-web').checked);
  palavras = j.palavras.map((p, i) => ({ termo: String(p.termo), intencao: String(p.intencao), onde: String(p.onde), marcada: i < 4 }));
  salvarTudo(); renderPalavras(); return (semBusca ? 'Feito sem consultar o Google (sem cota para isso). ' : '') + 'Marque as que interessam.';
});

// 02 Planejar
$('seo-planejar').onclick = () => ocupado($('seo-planejar'), 'seo-estado2', 'Planejando…', async () => {
  const marcadas = palavras.filter(p => p.marcada).map(p => p.termo);
  if (!marcadas.length) throw new Error('Marque ao menos uma palavra-chave.');
  const j = await gemini(`${negocio()}
Planeje UMA página de apresentação desta marca (não é blog). Defina de 4 a 6 partes em ordem de importância (ex.: quem somos, serviços, onde estamos, perguntas frequentes), cada uma com a palavra-chave que atende.
Palavras: ${JSON.stringify(marcadas)}
Responda somente JSON: {"partes":[{"titulo":"","palavra":""}]}`);
  partes = j.partes.map(p => ({ titulo: String(p.titulo), palavra: String(p.palavra) }));
  salvarTudo(); renderPlano(); return 'Edite os títulos ou apague o que não quiser.';
});
function renderPlano() {
  $('seo-plano').replaceChildren(...partes.map((p, i) => {
    const d = el('div', '', 'item'), campo = el('input'), x = el('button', '🗑 Tirar', 'borda');
    campo.value = p.titulo; campo.oninput = () => { p.titulo = campo.value; salvarTudo(); };
    x.onclick = () => { partes.splice(i, 1); salvarTudo(); renderPlano(); };
    d.append(campo, el('small', p.palavra), x); return d;
  }));
}

// 03 Produzir
$('seo-escrever').onclick = () => ocupado($('seo-escrever'), 'seo-estado3', 'Escrevendo… pode levar um minuto.', async () => {
  if (!partes.length) throw new Error('Monte a estrutura no passo 02.');
  if (pagina && !confirm('Substituir o texto atual da página?')) return;
  const preco = $('preco').value.trim();
  const j = await gemini(`Escreva em português do Brasil o texto da página de apresentação de uma marca (não é artigo de blog), para quem procura na região. ${negocio()}
${preco ? `Preço informado de ${$('servico').value}: R$ ${preco}.` : ''}
Use exatamente estas partes, cada uma como "## ": ${JSON.stringify(partes)}
Em perguntas frequentes, use "### " para cada pergunta. Cite a marca e a cidade com naturalidade no primeiro parágrafo.
Não invente preços, horários, prêmios, avaliações, depoimentos, tempo de mercado, estatísticas nem serviços não informados.
Responda somente JSON: {"title":"até 60 caracteres, com o nome da marca","meta":"entre 120 e 155 caracteres","h1":"","alt":"descrição da foto","corpo":"markdown simples, parágrafos separados por linha em branco, sem H1"}`);
  pagina = { publicado: pagina?.publicado, imagem: pagina?.imagem };
  for (const k of CAMPOS_PAG) pagina[k] = String(j[k] || '').replace(/\*\*/g, '');
  salvarTudo(); abrirPagina();
  if (!$('seo-aprovar').checked) return publicar();
  return 'Rascunho pronto. Revise e toque em Aprovar e publicar.';
});
const CAMPOS_PAG = ['title','meta','h1','corpo','alt'];
function abrirPagina() {
  if (!pagina) return;
  $('seo-editor').hidden = false;
  CAMPOS_PAG.forEach(k => $('art-' + k).value = pagina[k] || '');
  if (pagina.publicado) {
    const revisar = new Date(new Date(pagina.publicado + 'T12:00:00').getTime() + Number($('seo-freq').value) * 864e5).toISOString().slice(0, 10);
    $('seo-link').hidden = false;
    $('seo-link').textContent = `Publicada em ${br(pagina.publicado)}: ${site()}marca/ — ${revisar <= hoje() ? 'hora de revisar' : 'revisar em ' + br(revisar)}.`;
  }
  checar();
}
CAMPOS_PAG.forEach(k => $('art-' + k).addEventListener('input', () => {
  if (!pagina) return;
  pagina[k] = $('art-' + k).value; salvarTudo(); checar();
}));
$('seo-freq').addEventListener('change', abrirPagina);
function checar() {
  const a = pagina, norm = t => slugar(t || ''), marca = norm($('barbearia').value);
  const chaves = palavras.filter(p => p.marcada).map(p => norm(p.termo));
  const inicio = norm(a.title + ' ' + a.h1 + ' ' + a.corpo.slice(0, 500));
  const itens = [
    [a.title.length >= 30 && a.title.length <= 60, `Título com 30 a 60 letras (${a.title.length})`],
    [a.meta.length >= 70 && a.meta.length <= 155, `Meta descrição com 70 a 155 letras (${a.meta.length})`],
    [!!marca && norm(a.title + ' ' + a.h1).includes(marca), 'Nome da marca no título ou no H1'],
    [chaves.some(c => inicio.includes(c)), 'Uma palavra-chave logo no começo'],
    [(a.corpo.match(/^## /gm) || []).length >= 3, '3 partes ou mais'],
    [!!a.alt.trim(), 'Alt da foto']
  ];
  $('seo-check').replaceChildren(...itens.map(([ok, t]) => el('li', (ok ? '✅ ' : '⚠️ ') + t)));
}

// HTML da página: todo texto é escapado
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const site = () => $('gh-site').value.trim().replace(/\/?$/, '/');
function corpoHtml(md) {
  const linha = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const menu = [];
  const html = md.split(/\n\s*\n|\n(?=#{2,3} )|(?<=^#{2,3} .*)\n/m).map(b => b.trim()).filter(Boolean).map(b => {
    if (b.startsWith('### ')) return `<h3>${linha(b.slice(4))}</h3>`;
    if (b.startsWith('## ')) {
      const id = 'p' + (menu.length + 1); menu.push(`<a href="#${id}">${linha(b.slice(3))}</a>`);
      return `<h2 id="${id}">${linha(b.slice(3))}</h2>`;
    }
    if (/^[-*] /.test(b)) return `<ul>${b.split('\n').map(i => `<li>${linha(i.replace(/^[-*] /, ''))}</li>`).join('')}</ul>`;
    return `<p>${linha(b)}</p>`;
  }).join('\n');
  return `<nav>${menu.join(' · ')}</nav>\n${html}`;
}
// Aceita o código puro ou a tag inteira colada do Search Console
function verificacao() {
  const v = $('seo-verificacao').value.trim(), codigo = v.match(/content=["']([^"']+)/)?.[1] || v;
  return codigo ? `\n<meta name="google-site-verification" content="${esc(codigo)}">` : '';
}
function montarPagina(imagem) {
  const url = `${site()}marca/`, nome = $('barbearia').value;
  let zap = $('whatsapp').value.replace(/\D/g, '');
  if (zap.length === 10 || zap.length === 11) zap = '55' + zap;
  const insta = $('instagram').value.trim().replace(/^@/, '');
  const dados = JSON.stringify({ '@context': 'https://schema.org', '@type': 'HairSalon', name: nome, url, description: pagina.meta,
    ...($('local').value && { address: $('local').value }), ...(zap && { telephone: '+' + zap }),
    ...(/^[\w.]+$/.test(insta) && { sameAs: ['https://instagram.com/' + insta] }), ...(imagem && { image: url + imagem }) }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${verificacao()}
<title>${esc(pagina.title)}</title><meta name="description" content="${esc(pagina.meta)}"><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(pagina.title)}"><meta property="og:description" content="${esc(pagina.meta)}"><meta property="og:url" content="${esc(url)}">${imagem ? `<meta property="og:image" content="${esc(url + imagem)}">` : ''}
<script type="application/ld+json">${dados}<\/script>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:700px;margin:auto;padding:20px;color:#0f172a}img{max-width:100%;border-radius:14px}a{color:#047857}nav{font-size:.95rem;margin:12px 0}.cta{display:block;background:#059669;color:#fff;text-align:center;padding:14px;margin:12px 0;border-radius:14px;text-decoration:none}</style>
</head><body>
<main><h1>${esc(pagina.h1)}</h1>
${imagem ? `<img src="${esc(imagem)}" alt="${esc(pagina.alt)}">` : ''}
${zap ? `<a class="cta" href="https://wa.me/${zap}">Agende pelo WhatsApp</a>` : ''}
${corpoHtml(pagina.corpo)}
</main>
<footer><p><b>${esc(nome)}</b><br>${esc($('local').value)}${/^[\w.]+$/.test(insta) ? `<br><a href="https://instagram.com/${insta}">@${insta}</a>` : ''}</p>
${zap ? `<a class="cta" href="https://wa.me/${zap}">Falar no WhatsApp</a>` : ''}</footer>
</body></html>`;
}

// GitHub: cria ou atualiza um arquivo em docs/marca/
const b64 = t => btoa(Array.from(new TextEncoder().encode(t), c => String.fromCharCode(c)).join(''));
async function github(caminho, conteudoB64) {
  const url = `https://api.github.com/repos/${$('gh-repo').value.trim()}/contents/docs/marca/${caminho}`;
  const headers = { Authorization: 'Bearer ' + $('gh-token').value.trim(), Accept: 'application/vnd.github+json' };
  const atualArq = await fetch(url + '?ref=main', { headers, cache: 'no-store' });
  if (!atualArq.ok && atualArq.status !== 404) throw new Error(`GitHub recusou (${atualArq.status}). Confira o token.`);
  const antigo = atualArq.ok ? await atualArq.json() : null;
  const r = await fetch(url, { method: 'PUT', headers, body: JSON.stringify({ message: 'Página da marca: ' + caminho, branch: 'main', content: conteudoB64, sha: antigo?.sha }) });
  if (!r.ok) throw new Error(`Não publiquei ${caminho} (${r.status}). O token precisa de Contents: Read and write.`);
}
async function publicar() {
  if (!$('gh-token').value.trim()) throw new Error('Cole o token do GitHub em "Publicação automática".');
  if (!$('barbearia').value.trim() || !pagina.title.trim() || !pagina.h1.trim() || !pagina.corpo.trim()) throw new Error('Preencha o nome da barbearia, título, H1 e texto.');
  let imagem = pagina.imagem || '';
  if (fotos[atual]) {
    const c = document.createElement('canvas'); compor(c, 1200, 628, false);
    await github('foto.jpg', c.toDataURL('image/jpeg', .85).split(',')[1]);
    imagem = 'foto.jpg'; desenhar();
  }
  await github('index.html', b64(montarPagina(imagem)));
  pagina.publicado = hoje(); pagina.imagem = imagem; salvarTudo(); abrirPagina();
  if (!$('url').value.trim()) preencher({ url: site() + 'marca/' });
  return `No ar em alguns minutos: ${site()}marca/`;
}
$('art-publicar').onclick = () => {
  if (!pagina) return;
  // O CSV baixa no mesmo toque; se faltar algo na campanha, a página é publicada assim mesmo
  if (!$('url').value.trim() && $('gh-token').value.trim()) preencher({ url: site() + 'marca/' });
  const motivo = gerarCsv({ automatico: true });
  const nota = motivo ? `CSV não baixado: ${motivo}` : 'CSV da campanha baixado.';
  ocupado($('art-publicar'), 'seo-estado3', 'Publicando…', async () => {
    try { return `${await publicar()}\n${nota}`; }
    catch (e) { throw new Error(`${e.message}\n${nota}`); }
  });
};
$('art-csv').onclick = () => gerarCsv();
$('art-baixar').onclick = () => pagina && salvar(new Blob([montarPagina(pagina.imagem)], { type: 'text/html' }), 'pagina-da-marca.html');

// Abas de Minha marca
function subaba(nome) {
  document.querySelectorAll('[data-sub]').forEach(b => b.classList.toggle('ativa', b.dataset.sub === nome));
  document.querySelectorAll('[data-painel]').forEach(p => p.hidden = p.dataset.painel !== nome);
}
document.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => subaba(b.dataset.sub));
const TEMAS_SEO = [['💈', 'Barbearia', 'barbearia'], ['✂️', 'Corte', 'corte de cabelo masculino'], ['🧔', 'Barba', 'barba na barbearia'],
  ['🧒', 'Infantil', 'corte infantil'], ['💇‍♀️', 'Feminino', 'corte feminino'], ['📍', 'No Centro', 'barbearia no centro']];
$('temas-seo').replaceChildren(...TEMAS_SEO.map(([icone, nome, assunto]) => {
  const b = el('button'), i = el('b', icone);
  b.append(i, nome);
  b.onclick = () => {
    const cidade = $('local').value.split(',').pop().split('/')[0].split(' - ')[0].trim();
    $('seo-assunto').value = cidade ? `${assunto} em ${cidade}` : assunto;
    gravar('ads_seo-assunto', $('seo-assunto').value);
    subaba('pagina'); $('seo-assunto').scrollIntoView({ block: 'center' });
  };
  return b;
}));

renderPalavras(); renderPlano(); abrirPagina();
})();
