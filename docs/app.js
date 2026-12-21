const $ = id => document.getElementById(id);
const CAMPOS = ['pedido','tipo','barbearia','empresa','servico','local','orcamento','raio','url','modelo','titulos','longos','descricoes','temas','publico','keywords','negativas','objetivo','preco','whatsapp','instagram','chamada','tag','fotopedido','modelofoto'];
const linhas = id => $(id).value.split('\n').map(s => s.trim()).filter(Boolean);

// Armazenamento local (pode estar bloqueado em alguns navegadores)
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

[...CAMPOS, 'chave'].forEach(id => {
  const v = ler('ads_' + id);
  if (v !== null) $(id).value = v;
  $(id).addEventListener('input', () => { gravar('ads_' + id, $(id).value); conferir(); });
});

function preencher(obj) {
  for (const [id, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    $(id).value = Array.isArray(v) ? v.join('\n') : v;
    gravar('ads_' + id, $(id).value);
  }
  conferir();
}

function conferir() {
  const pmax = ['pmax','video'].includes($('tipo').value);
  document.querySelectorAll('.so-pmax').forEach(e => e.hidden = !pmax);
  document.querySelectorAll('.so-pesquisa').forEach(e => e.hidden = pmax);
  const a = [];
  const limite = (id, nome, max, qtd) => {
    const l = linhas(id);
    if (l.length > qtd) a.push(`${nome}: máximo de ${qtd} linhas.`);
    l.filter(t => t.length > max).forEach(t => a.push(`${nome} com ${t.length}/${max} letras: ${t}`));
  };
  limite('titulos', 'Título', 30, 15);
  limite('descricoes', 'Descrição', 90, pmax ? 5 : 4);
  if (pmax) {
    limite('longos', 'Título longo', 90, 5);
    if ($('empresa').value.length > 25) a.push('Nome da empresa passa de 25 letras.');
  }
  $('avisos').textContent = a.join('\n');
  atualizar();
  return a;
}
$('tipo').addEventListener('change', conferir);

// Importa o arquivo de dados e guarda as campanhas para o Passo 2
let importadas = null;
try { importadas = JSON.parse(ler('ads_importadas')); } catch {}
async function importar(e) {
  const arquivo = e.target.files[0];
  e.target.value = '';
  if (!arquivo) return;
  try {
    const d = JSON.parse(await arquivo.text()).colecoes.campanhas[0].dados;
    const todas = [d.campanha, ...(d.campanhas || [])].filter(c => c?.nome);
    if (!todas.length) throw new Error();
    importadas = { barbearia: d.barbearia, filiais: d.filiais || [], precos: d.precos || {}, campanhas: todas };
    gravar('ads_importadas', JSON.stringify(importadas));
    precos = { ...precos, ...d.precos }; gravar('ads_precos', JSON.stringify(precos));
    usarImportada(todas[0]);
    const cr = d.criativo || {};
    preencher({ chamada: cr.chamada, tag: cr.tagTexto?.trim() });
    if (temas[cr.tema]) escolherTema(cr.tema);
    if (cr.foto?.startsWith('data:image/') && !fotos.length) {
      const img = new Image(); img.src = cr.foto; await img.decode(); fotos.push(novo(img)); abrir(0);
    }
    ir('criar');
    $('importadas').scrollIntoView({ block: 'center' });
  } catch { alert('Não consegui ler esse arquivo.'); }
}
$('importar').onchange = $('importar2').onchange = importar;
const servicoDe = c => c.servico || c.nome.split('—')[0].replace('Campanha', '').trim();
function usarImportada(c) {
  const d = importadas, f = d.filiais.find(f => f.id === c.filialId) || {};
  idAtual = null;
  preencher({
    tipo: c.tipo || 'pesquisa', barbearia: d.barbearia, empresa: d.barbearia, servico: servicoDe(c),
    local: f.endereco, orcamento: c.orcamentoDia, raio: c.raioKm,
    titulos: (c.titulos || []).map(t => t.trim()), descricoes: c.descricoes || [], publico: c.publico || [], longos: c.longos || [], temas: c.temas || [],
    whatsapp: f.whatsapp, instagram: f.instagram, objetivo: c.objetivo, preco: dinheiro(d.precos[c.servicoId]),
    keywords: c.keywords || [], negativas: c.negativas || [], chamada: '', tag: ''
  });
  ultimoModelo = assinatura(); gravar('ads_ultimo', ultimoModelo);
}
function renderImportadas() {
  const tem = !!importadas?.campanhas.length;
  $('servicos').hidden = tem; $('limparimportadas').hidden = !tem;
  $('importadas').replaceChildren(...(tem ? importadas.campanhas : []).map(c => {
    const caixa = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button');
    const feito = csvFeito(servicoDe(c)), icone = document.createElement('b'), nota = document.createElement('small');
    icone.textContent = feito ? '📄✅' : iconeDe(c);
    nota.textContent = feito ? `CSV ${feito}` : c.tipo === 'pmax' ? 'Perf. Max' : 'Pesquisa';
    b.append(icone, c.nome.replace(/^\d+\s+/, ''), nota);
    b.className = $('servico').value === servicoDe(c) ? 'ativa' : '';
    b.onclick = () => {
      const temTexto = linhas('titulos').length || linhas('descricoes').length;
      if (temTexto && assinatura() !== ultimoModelo && !confirm('Trocar os textos da tela? Salve com 💾 antes, se quiser guardar as edições.')) return;
      usarImportada(c);
    };
    x.textContent = '×'; x.setAttribute('aria-label', 'Excluir ' + c.nome);
    x.onclick = () => {
      if (!confirm(`Excluir "${c.nome}" da lista?`)) return;
      importadas.campanhas = importadas.campanhas.filter(o => o !== c);
      gravar('ads_importadas', JSON.stringify(importadas)); renderImportadas();
    };
    caixa.append(b, x); return caixa;
  }));
}
function iconeDe(c) {
  const t = c.nome.toLowerCase();
  return [['geral', '🚀'], ['centro', '📍'], ['chegada', '⏱️'], ['tarde', '🌙'], ['idades', '👨‍👦'], ['barba', '🧔'], ['feminino', '💇‍♀️'], ['infantil', '🧒']].find(([p]) => t.includes(p))?.[1] || '💈';
}
$('limparimportadas').onclick = () => {
  if (!confirm('Apagar a lista importada? Os modelos por serviço voltam a aparecer.')) return;
  importadas = null; gravar('ads_importadas', 'null'); renderImportadas();
};

// CSVs já gerados, para não repetir anúncio
let csvs = {};
try { csvs = JSON.parse(ler('ads_csv')) || {}; } catch {}
const chaveCsv = s => (s || '').trim().toLowerCase();
function csvFeito(servico) { return csvs[chaveCsv(servico)]; }

$('gerar').onclick = async () => {
  const chave = $('chave').value.trim();
  if (!chave) { $('config').open = true; $('estado').textContent = 'Cole sua chave do Gemini.'; return; }
  if (!$('pedido').value.trim()) { $('estado').textContent = 'Fale ou digite o que quer anunciar.'; return; }
  const txt = { type: 'STRING' }, num = { type: 'NUMBER' }, lista = { type: 'ARRAY', items: txt };
  const props = { tipo: { type: 'STRING', enum: ['pesquisa', 'pmax', 'maps', 'video'] }, barbearia: txt, empresa: txt, servico: txt, local: txt, url: txt,
    orcamento: num, raio: num, ideias: lista, titulos: lista, longos: lista, descricoes: lista, temas: lista, publico: lista, keywords: lista, negativas: lista };
  const atuais = Object.fromEntries(['tipo','objetivo','preco','barbearia','servico','local','orcamento','raio','url'].map(i => [i, $(i).value]));
  const prompt = `Você é gestor de tráfego pago. Preencha uma campanha do Google Ads em português do Brasil a partir do direcionamento.
Direcionamento: ${$('pedido').value}
Dados já preenchidos (o direcionamento tem prioridade): ${JSON.stringify(atuais)}
Regras: se barbearia, local ou url não forem conhecidos, devolva texto vazio; se orcamento ou raio não forem conhecidos, devolva 0. Se o tipo não for dito, use pmax.
empresa: até 25 caracteres. titulos: 12, até 30 caracteres, ao menos um com até 15. longos: 4, até 90. descricoes: 4, até 90, ao menos uma com até 60.
temas: 10 temas de pesquisa. publico: 4 linhas. keywords: 12. negativas: 10. ideias: 3 ideias de campanha, incluindo um roteiro curto de vídeo.
Objetivo: ${$('objetivo').value}. Use somente o preço informado acima, se houver.
Não invente preços, promoções, prêmios, endereços nem promessas.`;
  $('gerar').disabled = true; $('estado').textContent = 'Preenchendo…';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent($('modelo').value.trim())}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: props, required: Object.keys(props) } }
      })
    });
    const res = await r.json();
    if (r.status === 429) throw new Error('sua chave da API está sem cota. A assinatura do app Gemini não vale para a chave: ative o faturamento no Google AI Studio ou tente amanhã.');
    if (!r.ok) throw new Error(res.error?.message || r.status);
    const { ideias, ...out } = JSON.parse(res.candidates[0].content.parts.filter(p => !p.thought).map(p => p.text || '').join(''));
    const ul = document.createElement('ul');
    ideias.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.append(li); });
    $('ideias').replaceChildren(ul);
    for (const k of ['barbearia','empresa','servico','local','url','orcamento','raio']) if (!out[k]) delete out[k];
    preencher(out);
    $('estado').textContent = 'Preenchido. Revise e edite o que quiser.';
  } catch (err) {
    $('estado').textContent = 'Erro: ' + err.message;
  } finally { $('gerar').disabled = false; }
};

// ---------- Voz ----------
const Voz = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!Voz) $('falar').onclick = () => { $('pedido').focus(); $('estado').textContent = 'Use o microfone do teclado para ditar.'; };
else {
  let rec = null;
  $('falar').onclick = () => {
    if (rec) return rec.stop();
    rec = new Voz(); rec.lang = 'pt-BR'; rec.continuous = true;
    rec.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) $('pedido').value = ($('pedido').value + ' ' + e.results[i][0].transcript).trim();
      gravar('ads_pedido', $('pedido').value);
    };
    rec.onerror = () => $('estado').textContent = 'Microfone indisponível. Use o microfone do teclado.';
    rec.onend = () => { rec = null; $('falar').textContent = '🎤 Falar'; };
    rec.start(); $('falar').textContent = '⏹ Parar';
  };
}

// ---------- Imagens ----------
const fotos = []; let atual = -1;
const MAX_FOTOS = 20;
const AJUSTES = ['zoom','x','y','brilho','contraste','saturacao'];
const DO_FORMATO = ['zoom','x','y'];
const chaveDe = (W, H) => (W / H).toFixed(2);
const chaveAtual = () => formato === 'pesquisa' ? '1.00' : chaveDe(...formato.split('x').map(Number));
const medidas = f => f.giro % 180 !== 0 ? [f.img.naturalHeight, f.img.naturalWidth] : [f.img.naturalWidth, f.img.naturalHeight];
// Cada formato tem seu próprio enquadramento; se o corte fosse grande, começa com a foto inteira
function enquadre(f, W, H) {
  const chave = chaveDe(W, H);
  f.por ||= {};
  if (!f.por[chave]) {
    const [iw, ih] = medidas(f), r = (iw / ih) / (W / H);
    f.por[chave] = { zoom: f.zoom ?? 1, x: f.x ?? .5, y: f.y ?? .5, inteira: Math.min(r, 1 / r) < .8 };
  }
  return f.por[chave];
}
const enquadreAtual = f => enquadre(f, ...(formato === 'pesquisa' ? [1, 1] : formato.split('x').map(Number)));
const NOMES = { '1.00': 'Quadrado 1:1', '0.56': 'Stories 9:16', '1.91': 'Paisagem 1,91:1', '0.80': 'Retrato 4:5' };
function mostrarAjustes() {
  const f = fotos[atual];
  if (!f) return;
  const e = enquadreAtual(f);
  AJUSTES.forEach(k => $(k).value = DO_FORMATO.includes(k) ? e[k] : f[k]);
  $('inteira').checked = e.inteira; $('pronta').checked = !!f.pronta;
  $('ajustando').textContent = `Zoom e posição valem só para: ${NOMES[chaveAtual()]}`;
}
const novo = img => ({ img, brilho: 1, contraste: 1, saturacao: 1, giro: 0 });
const temas = { ouro: ['Ouro Clássico', '#06281c', '#8a6d1f'], verde: ['Verde Barber', '#064e3b', '#059669'], noite: ['Noite Premium', '#0b0b0c', '#3a2c0f'] };
let tema = 'noite', formato = '1080x1080', logo = null;

$('fotos').onchange = async e => {
  const arquivos = [...e.target.files];
  e.target.value = '';
  if (fotos.length + arquivos.length > MAX_FOTOS) alert(`São no máximo ${MAX_FOTOS} imagens.`);
  for (const f of arquivos.slice(0, MAX_FOTOS - fotos.length)) {
    const img = new Image();
    img.src = URL.createObjectURL(f);
    try { await img.decode(); fotos.push(novo(img)); } catch { alert('Imagem não suportada: ' + f.name); }
  }
  if (fotos.length) abrir(fotos.length - 1);
};

function abrir(i) {
  atual = i;
  $('editor').hidden = i < 0;
  $('miniaturas').replaceChildren(...fotos.map((f, n) => {
    const m = document.createElement('img');
    m.src = f.img.src; m.alt = 'Imagem ' + (n + 1); m.className = n === i ? 'ativa' : ''; m.onclick = () => abrir(n);
    const caixa = document.createElement('div'), x = document.createElement('button');
    x.textContent = '×'; x.setAttribute('aria-label', 'Excluir imagem ' + (n + 1)); x.onclick = () => excluirFoto(n);
    caixa.append(m, x);
    return caixa;
  }));
  $('acoes-fotos').hidden = !fotos.length;
  if (i >= 0) {
    const img = fotos[i].img;
    $('pequena').textContent = Math.min(img.naturalWidth, img.naturalHeight) < 600 ? 'Foto pequena: pode ficar borrada.' : '';
  }
  desenhar();
}

// Desenha a foto (ou o fundo do tema); com arte=true escreve os textos por cima
function compor(c, W, H, arte) {
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true }), f = fotos[atual], [, c1, c2] = temas[tema];
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (f) {
    const e = enquadre(f, W, H), [iw, ih] = medidas(f);
    const pintar = (s, x, y) => {
      ctx.save();
      ctx.translate((W - iw * s) * x + iw * s / 2, (H - ih * s) * y + ih * s / 2);
      ctx.rotate(f.giro * Math.PI / 180);
      ctx.drawImage(f.img, -f.img.naturalWidth * s / 2, -f.img.naturalHeight * s / 2, f.img.naturalWidth * s, f.img.naturalHeight * s);
      ctx.restore();
    };
    if (e.inteira) {
      // Fundo: a própria foto escurecida preenche as sobras
      pintar(Math.max(W / iw, H / ih), .5, .5);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    }
    pintar((e.inteira ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih)) * e.zoom, e.x, e.y);
    // Ajuste de cor pixel a pixel (ctx.filter não funciona em todo iPhone)
    if (f.brilho !== 1 || f.contraste !== 1 || f.saturacao !== 1) {
      const d = ctx.getImageData(0, 0, W, H), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const cinza = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2];
        for (let k = 0; k < 3; k++) p[i + k] = ((cinza + (p[i + k] - cinza) * f.saturacao) * f.brilho - 128) * f.contraste + 128;
      }
      ctx.putImageData(d, 0, 0);
    }
  }
  if (!arte || f?.pronta) return;
  const sombra = ctx.createLinearGradient(0, H * .45, 0, H);
  sombra.addColorStop(0, 'transparent'); sombra.addColorStop(1, 'rgba(0,0,0,.9)');
  ctx.fillStyle = sombra; ctx.fillRect(0, 0, W, H);
  const texto = (t, y, tam, cor, fundo) => {
    do { ctx.font = `bold ${tam}px system-ui, sans-serif`; tam -= 2; } while (ctx.measureText(t).width > W - 140 && tam > 18);
    if (fundo) { ctx.fillStyle = fundo; ctx.beginPath(); ctx.rect(50, y - tam - 14, ctx.measureText(t).width + 40, tam + 38); ctx.fill(); }
    ctx.fillStyle = cor; ctx.fillText(t, 70, y);
  };
  ctx.textAlign = 'left';
  if ($('mostrarlogo').checked) {
    if (logo) { const s = Math.min(260 / logo.naturalWidth, 160 / logo.naturalHeight); ctx.drawImage(logo, 50, 50, logo.naturalWidth * s, logo.naturalHeight * s); }
    else if ($('barbearia').value) texto($('barbearia').value, 100, 40, '#fff', 'rgba(0,0,0,.65)');
  }
  const preco = $('preco').value.trim();
  const tag = $('tag').value.trim() || [$('servico').value, preco && 'R$ ' + preco].filter(Boolean).join(' · ');
  const chamada = ($('chamada').value.trim() || $('servico').value || $('barbearia').value).toUpperCase();
  if ($('mostrartag').checked && tag) texto(tag, H - 250, 40, '#111', '#f59e0b');
  texto(chamada, H - 150, 76, '#fff');
  if ($('whatsapp').value) texto('Agende no WhatsApp', H - 60, 36, '#fff', '#059669');
}

function desenhar() {
  document.querySelectorAll('#abas button').forEach(b => b.classList.toggle('ativa', b.dataset.f === formato));
  const busca = formato === 'pesquisa';
  $('busca').hidden = !busca; $('arte-area').hidden = busca;
  if (busca) {
    $('b-termo').textContent = linhas('keywords')[0] || 'barbearia perto de mim';
    $('b-nome').textContent = $('barbearia').value;
    $('b-titulo').textContent = linhas('titulos')[0] || 'Seu título aparece aqui';
    $('b-desc').textContent = linhas('descricoes')[0] || 'Sua descrição aparece aqui.';
    compor($('b-foto'), 200, 200, false);
  } else compor($('tela'), ...formato.split('x').map(Number), ['1080x1080', '1080x1920'].includes(formato));
  mostrarAjustes();
}

AJUSTES.forEach(k => $(k).addEventListener('input', () => {
  const f = fotos[atual];
  (DO_FORMATO.includes(k) ? enquadreAtual(f) : f)[k] = Number($(k).value);
  desenhar();
}));
$('inteira').onchange = () => { Object.assign(enquadreAtual(fotos[atual]), { inteira: $('inteira').checked, zoom: 1, x: .5, y: .5 }); desenhar(); };
$('pronta').onchange = () => { fotos[atual].pronta = $('pronta').checked; desenhar(); };
$('girar').onclick = () => { fotos[atual].giro = (fotos[atual].giro + 90) % 360; desenhar(); };
function excluirFoto(n) {
  if (!confirm('Excluir esta foto?')) return;
  fotos.splice(n, 1); abrir(Math.min(n, fotos.length - 1));
}
$('remover').onclick = () => excluirFoto(atual);
$('removertodas').onclick = () => { if (confirm('Excluir todas as fotos?')) { fotos.length = 0; abrir(-1); } };
['chamada','tag','mostrartag','mostrarlogo'].forEach(k => $(k).addEventListener('input', desenhar));
document.querySelectorAll('#abas button').forEach(b => b.onclick = () => { formato = b.dataset.f; desenhar(); });
function escolherTema(t) {
  tema = t; gravar('ads_tema', t);
  $('temas-arte').replaceChildren(...Object.entries(temas).map(([id, [nome, a, b]]) => {
    const el = document.createElement('button'), cor = document.createElement('i');
    cor.style.background = `linear-gradient(135deg, ${a}, ${b})`;
    el.className = id === tema ? 'ativa' : ''; el.append(cor, nome); el.onclick = () => escolherTema(id);
    return el;
  }));
  desenhar();
}

// Arrastar para enquadrar
let ultimo = null;
$('tela').onpointerdown = e => { ultimo = e; $('tela').setPointerCapture(e.pointerId); };
$('tela').onpointerup = $('tela').onpointercancel = () => ultimo = null;
$('tela').onpointermove = e => {
  if (!ultimo || !fotos[atual]) return;
  const f = fotos[atual], c = $('tela'), q = enquadreAtual(f);
  // O canvas usa object-fit: contain, então a escala vem da menor razão
  const escala = 1 / Math.min(c.clientWidth / c.width, c.clientHeight / c.height);
  const [iw, ih] = medidas(f);
  const s = (q.inteira ? Math.min(c.width / iw, c.height / ih) : Math.max(c.width / iw, c.height / ih)) * q.zoom;
  const mover = (k, delta, sobra) => { if (Math.abs(sobra) > 1) q[k] = Math.min(1, Math.max(0, q[k] - delta / sobra)); };
  mover('x', (e.clientX - ultimo.clientX) * escala, iw * s - c.width);
  mover('y', (e.clientY - ultimo.clientY) * escala, ih * s - c.height);
  ultimo = e; desenhar();
};

function salvar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const jpg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', .9));
$('baixar').onclick = async () => salvar(await jpg($('tela')), `arte-${formato}.jpg`);
$('todos').onclick = async () => {
  const c = document.createElement('canvas');
  for (const [W, H] of [[1200, 628], [1200, 1200], [960, 1200]]) {
    compor(c, W, H, false);
    salvar(await jpg(c), `anuncio-${atual + 1}-${W}x${H}.jpg`);
    await new Promise(ok => setTimeout(ok, 400));
  }
};

// Logo: cabe inteiro no quadro, sem cortar
$('logo').onchange = async e => {
  const img = new Image();
  img.src = URL.createObjectURL(e.target.files[0]);
  try { await img.decode(); logo = img; $('logos').hidden = false; desenhar(); } catch { alert('Logo não suportado.'); }
};
function baixarLogo(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const s = Math.min(W / logo.naturalWidth, H / logo.naturalHeight) * .9;
  c.getContext('2d').drawImage(logo, (W - logo.naturalWidth * s) / 2, (H - logo.naturalHeight * s) / 2, logo.naturalWidth * s, logo.naturalHeight * s);
  c.toBlob(b => salvar(b, `logo-${W}x${H}.png`), 'image/png');
}
$('logo1').onclick = () => baixarLogo(1200, 1200);
$('logo4').onclick = () => baixarLogo(1200, 300);

// ---------- Vídeos ----------
const youtube = [];
const idYoutube = u => u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/)?.[1];
function cartao(rotulo, midia, aoRemover) {
  const div = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button');
  p.textContent = rotulo; p.className = 'nota';
  b.textContent = 'Remover vídeo'; b.className = 'borda'; b.onclick = () => { div.remove(); aoRemover?.(); };
  div.append(midia, p, b); $('videos').append(div);
  return p;
}
function player(src, nome) {
  const v = document.createElement('video'); v.controls = true; v.preload = 'metadata'; v.playsInline = true;
  const p = cartao(nome, v);
  v.onloadedmetadata = () => {
    const forma = v.videoWidth > v.videoHeight ? 'horizontal' : v.videoWidth < v.videoHeight ? 'vertical' : 'quadrado';
    p.textContent = `${nome}: ${Math.round(v.duration)} s, ${forma}. ${v.duration < 10 ? '⚠ Menor que 10 s, o Google não aceita.' : 'Duração ok.'}`;
  };
  v.onerror = () => p.textContent = 'Não consegui abrir esse vídeo.';
  v.src = src;
}
$('addlink').onclick = () => {
  const u = $('link').value.trim(), id = idYoutube(u);
  if (id) {
    if (youtube.includes(id)) return;
    if (youtube.length >= 15) return alert('Máximo de 15 vídeos.');
    youtube.push(id);
    const a = document.createElement('a'), img = document.createElement('img');
    a.href = `https://youtu.be/${id}`; a.target = '_blank'; a.rel = 'noopener';
    img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; img.alt = 'Abrir vídeo no YouTube'; a.append(img);
    cartao('YouTube. Confira se tem 10 s ou mais.', a, () => youtube.splice(youtube.indexOf(id), 1));
  } else if (/^https:\/\/\S+\.(mp4|webm|mov)(\?\S*)?$/i.test(u)) player(u, 'Vídeo do link');
  else return alert('Use um link do YouTube ou um link https de arquivo .mp4.');
  $('link').value = '';
};
$('video').onchange = e => { const f = e.target.files[0]; if (f) player(URL.createObjectURL(f), f.name); e.target.value = ''; };

// ---------- CSV do Google Ads Editor ----------
// Devolve '' se baixou o CSV, ou o motivo de não ter baixado
function gerarCsv({ automatico } = {}) {
  const recusa = m => { if (!automatico) alert(m); return m; };
  if ($('tipo').value === 'video') return recusa('YouTube / Display não sai em CSV. Crie no Google Ads e use os botões Copiar.');
  const pmax = $('tipo').value === 'pmax';
  const t = linhas('titulos'), d = linhas('descricoes'), l = linhas('longos'), k = linhas('keywords');
  const url = $('url').value.trim();
  if (conferir().length) return recusa('Corrija os avisos em vermelho antes de exportar.');
  if (t.length < 3 || d.length < 2) return recusa('Precisa de 3 títulos e 2 descrições.');
  if (pmax && (!l.length || !$('empresa').value.trim() || !t.some(x => x.length <= 15) || !d.some(x => x.length <= 60)))
    return recusa('Performance Max pede: nome da empresa, 1 título longo, 1 título com até 15 letras e 1 descrição com até 60.');
  if (!pmax && !k.length) return recusa('Precisa de 1 palavra-chave.');
  if (!url.startsWith('https://')) return recusa('Informe a URL do seu site, começando com https://');
  const antes = csvFeito($('servico').value);
  if (antes && (automatico || !confirm(`Você já gerou o CSV de "${$('servico').value}" em ${antes}. Importar de novo pode repetir o anúncio. Gerar mesmo assim?`))) return `CSV já gerado em ${antes}.`;
  const campanha = `${$('barbearia').value || $('empresa').value || 'Barbearia'} - ${$('servico').value}`, grupo = $('servico').value;
  const base = { Campaign: campanha, 'Campaign Type': pmax ? 'Performance Max' : 'Search', 'Campaign Daily Budget': $('orcamento').value, 'Bid Strategy Type': pmax ? 'Maximize conversions' : 'Maximize clicks', 'Campaign Status': 'Paused' };
  const textos = { 'Final URL': url };
  t.forEach((v, i) => textos['Headline ' + (i + 1)] = v);
  d.forEach((v, i) => textos['Description ' + (i + 1)] = v);
  const rows = [base];
  if (pmax) {
    l.forEach((v, i) => textos['Long headline ' + (i + 1)] = v);
    youtube.forEach((v, i) => textos['Video ID ' + (i + 1)] = v);
    rows.push({ Campaign: campanha, 'Asset Group': grupo, 'Business name': $('empresa').value.trim(), ...textos });
    linhas('temas').forEach(v => rows.push({ Campaign: campanha, 'Asset Group': grupo, 'Search theme': v }));
  } else {
    k.forEach(w => rows.push({ Campaign: campanha, 'Ad Group': grupo, Keyword: w, 'Criterion Type': 'Phrase' }));
    rows.push({ Campaign: campanha, 'Ad Group': grupo, 'Ad type': 'Responsive search ad', ...textos });
  }
  linhas('negativas').forEach(w => rows.push({ Campaign: campanha, Keyword: w, 'Criterion Type': 'Campaign Negative Phrase' }));
  const cab = [...new Set(rows.flatMap(Object.keys))];
  // Células que começam com = + - @ são neutralizadas (evita fórmulas em planilhas)
  const cel = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = [cab, ...rows.map(r => cab.map(c => r[c]))].map(l => l.map(cel).join(',')).join('\r\n');
  salvar(new Blob(['﻿' + csv], { type: 'text/csv' }), `campanha-${chaveCsv($('servico').value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') || 'google-ads'}.csv`);
  csvs[chaveCsv($('servico').value)] = new Date().toLocaleDateString('pt-BR'); gravar('ads_csv', JSON.stringify(csvs));
  renderImportadas(); listarCampanhas(); atualizar();
  return '';
}
$('csv').onclick = () => gerarCsv();
// ---------- Telas ----------
const TELAS = {
  inicio: ['Início', 'Monte, simule e exporte campanhas'],
  criar: ['Nova campanha', 'Passos 1 e 2: tráfego e serviço'],
  criativos: ['Estúdio criativo', 'Passo 3: foto, tema e formato'],
  publicar: ['Publicar', 'Revise e exporte'],
  conteudo: ['Minha marca', 'Pesquisar, planejar e produzir']
};
function ir(t) {
  document.querySelectorAll('.tela').forEach(e => e.hidden = e.dataset.tela !== t);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('ativa', b.dataset.ir === t));
  [$('titulo').textContent, $('subtitulo').textContent] = TELAS[t];
  scrollTo(0, 0);
  atualizar(); desenhar();
}
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => {
  if (b.dataset.tipo) preencher({ tipo: b.dataset.tipo });
  ir(b.dataset.ir);
});

// ---------- Listas editáveis (guardadas nos campos ocultos) ----------
function escrever(id, itens) {
  $(id).value = itens.join('\n'); gravar('ads_' + id, $(id).value);
}
function adicionar(id, v) {
  if (linhas(id).includes(v)) return;
  escrever(id, [...linhas(id), v]); renderListas(); conferir();
}
function renderListas() {
  document.querySelectorAll('.lista').forEach(caixa => {
    const id = caixa.dataset.de, max = Number(caixa.dataset.max), chips = caixa.classList.contains('chips');
    const itens = linhas(id);
    const h = document.createElement('h3'); h.textContent = `${caixa.dataset.nome} (${itens.length})`;
    const corpo = document.createElement('div'); corpo.className = 'itens';
    itens.forEach((v, i) => {
      const linha = document.createElement('div'), x = document.createElement('button');
      x.textContent = chips ? '×' : '🗑'; x.setAttribute('aria-label', 'Apagar ' + v);
      x.onclick = () => { const l = linhas(id); l.splice(i, 1); escrever(id, l); renderListas(); conferir(); };
      if (chips) { const s = document.createElement('span'); s.textContent = v; linha.append(s, x); }
      else {
        const cp = document.createElement('button');
        cp.textContent = '📋'; cp.setAttribute('aria-label', 'Copiar'); cp.onclick = () => copiar(campo.value, cp);
        const campo = document.createElement(max > 30 ? 'textarea' : 'input'), n = document.createElement('small');
        campo.value = v; if (campo.rows) campo.rows = 2;
        const contar = () => { if (max) { n.textContent = `${campo.value.length}/${max}`; n.className = campo.value.length > max ? 'erro' : ''; } };
        campo.oninput = () => {
          const todos = $(id).value.split('\n').map(s => s.trim()).filter(Boolean);
          todos[i] = campo.value.replace(/\n/g, ' '); escrever(id, todos); contar(); conferir();
        };
        campo.onchange = renderListas;
        contar(); linha.append(campo, n, cp, x);
      }
      corpo.append(linha);
    });
    const novoItem = document.createElement('form'), inp = document.createElement('input'), mais = document.createElement('button');
    inp.placeholder = 'Adicionar…'; mais.textContent = '+';
    novoItem.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) adicionar(id, inp.value.trim()); };
    novoItem.append(inp, mais);
    const tudo = document.createElement('button');
    tudo.textContent = '📋 Copiar todos'; tudo.className = 'borda';
    tudo.onclick = () => copiar(linhas(id).join('\n'), tudo);
    tudo.hidden = !itens.length;
    caixa.replaceChildren(h, corpo, novoItem, tudo);
  });
}

async function copiar(texto, botao) {
  try { await navigator.clipboard.writeText(texto); }
  catch {
    const t = document.createElement('textarea'); t.value = texto; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove();
    if (!ok) return alert('Não consegui copiar. Selecione o texto e copie.');
  }
  const antes = botao.textContent; botao.textContent = '✓';
  setTimeout(() => botao.textContent = antes, 1200);
}

// ---------- Gerador de foto ----------
const paraBase64 = img => {
  const c = document.createElement('canvas'), s = Math.min(1, 1536 / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = img.naturalWidth * s; c.height = img.naturalHeight * s;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .9).split(',')[1];
};
$('gerarfoto').onclick = async () => {
  const aviso = t => $('fotoestado').textContent = t;
  const chave = $('chave').value.trim(), pedido = $('fotopedido').value.trim();
  if (!chave) return aviso('Cole sua chave do Gemini na aba Início.');
  if (!pedido) return aviso('Descreva a foto que você quer.');
  if (fotos.length >= MAX_FOTOS) return aviso('Limite de fotos atingido. Exclua uma antes.');
  const base = $('usarbase').checked;
  if (base && !fotos[atual]) return aviso('Suba ou selecione uma foto para editar.');
  const parts = [{ text: `${pedido}. Fotografia realista para anúncio de barbearia, sem texto, sem logotipo e sem marca d'água desenhada.` }];
  if (base) parts.push({ inlineData: { mimeType: 'image/jpeg', data: paraBase64(fotos[atual].img) } });
  const chamar = async comFormato => {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent($('modelofoto').value.trim())}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({ contents: [{ parts }], ...(comFormato && { generationConfig: { responseModalities: ['TEXT', 'IMAGE'], responseFormat: { image: { aspectRatio: $('proporcao').value } } } }) })
    });
    return { r, j: await r.json() };
  };
  $('gerarfoto').disabled = true; aviso('Gerando a foto… pode levar um minuto.');
  try {
    let { r, j } = await chamar(true);
    if (r.status === 400) ({ r, j } = await chamar(false));
    if (r.status === 429) throw new Error(/limit: 0\b/.test(j.error?.message)
      ? 'sua chave está no plano grátis, que não inclui gerar imagem por aqui. Use "Criar no app Gemini" ou ative o faturamento no Google AI Studio.'
      : 'limite de uso atingido. Tente mais tarde.');
    if (!r.ok) throw new Error(j.error?.message || r.status);
    const parte = j.candidates?.[0]?.content?.parts?.filter(p => p.inlineData && !p.thought).pop();
    if (!parte) throw new Error('O Gemini não devolveu imagem. Mude a descrição e tente de novo.');
    const img = new Image();
    img.src = `data:${parte.inlineData.mimeType};base64,${parte.inlineData.data}`;
    await img.decode();
    if (fotos.length >= MAX_FOTOS) throw new Error('Limite de fotos atingido.');
    fotos.push(novo(img)); abrir(fotos.length - 1);
    aviso('Foto criada. Ela está no estúdio acima.');
  } catch (err) { aviso('Erro: ' + err.message); }
  finally { $('gerarfoto').disabled = false; }
};

$('appgemini').onclick = () => {
  const pedido = $('fotopedido').value.trim();
  if (!pedido) return $('fotoestado').textContent = 'Descreva a foto que você quer.';
  copiar(`Crie uma imagem: ${pedido}. Fotografia realista para anúncio de barbearia, proporção ${$('proporcao').value}, sem texto e sem logotipo.`, $('appgemini'));
  open('https://gemini.google.com/app', '_blank', 'noopener');
  $('fotoestado').textContent = 'Descrição copiada. Cole no Gemini, baixe a imagem e volte aqui em "Adicionar fotos".';
};

// ---------- Serviços e banco de ideias ----------
let precos = {};
try { precos = JSON.parse(ler('ads_precos')) || {}; } catch {}
function dinheiro(v) { return v ? Number(v).toFixed(2).replace('.', ',') : ''; }
let ultimoModelo = ler('ads_ultimo');
const assinatura = () => JSON.stringify(['titulos','descricoes','keywords','negativas','publico','longos','temas'].map(linhas));

function aplicar(s) {
  const temTexto = linhas('titulos').length || linhas('descricoes').length;
  if (temTexto && assinatura() !== ultimoModelo && !confirm(`Trocar os textos atuais pelo modelo de ${s.nome}?`)) return;
  const cidade = $('local').value.split(',').pop().split('/')[0].trim();
  const m = montarModelo(s, $('barbearia').value, cidade, $('raio').value);
  preencher({ ...m, servico: s.nome });
  $('preco').value = dinheiro(precos[s.id]); gravar('ads_preco', $('preco').value);
  $('tag').value = $('chamada').value = ''; gravar('ads_tag', ''); gravar('ads_chamada', '');
  ultimoModelo = assinatura(); gravar('ads_ultimo', ultimoModelo);
  $('aplicado').hidden = false; $('aplicado').textContent = `✓ Modelos de ${s.nome} aplicados.`;
  renderServicos(); renderBanco();
}
function renderServicos() {
  $('servicos').replaceChildren(...SERVICOS.map(s => {
    const b = document.createElement('button'), i = document.createElement('b'), p = document.createElement('small');
    i.textContent = s.icone; p.textContent = precos[s.id] ? 'R$ ' + dinheiro(precos[s.id]) : 'A definir';
    b.className = $('servico').value === s.nome ? 'ativa' : '';
    b.append(i, s.nome, p); b.onclick = () => aplicar(s);
    return b;
  }));
}
function renderBanco() {
  const s = SERVICOS.find(s => s.nome === $('servico').value);
  $('banco').hidden = !s;
  if (!s) return;
  $('banco-nome').textContent = s.nome;
  $('banco-itens').replaceChildren(...[['titulos', 'Títulos', s.extras], ['descricoes', 'Descrições', s.descricoes], ['keywords', 'Palavras-chave', s.keywords]].flatMap(([id, nome, itens]) => {
    const h = document.createElement('h3'); h.textContent = nome;
    return [h, ...itens.map(v => {
      const b = document.createElement('button'); b.textContent = '⊕ ' + v; b.onclick = () => adicionar(id, v);
      return b;
    })];
  }));
}
$('preco').addEventListener('input', () => {
  const s = SERVICOS.find(s => s.nome === $('servico').value);
  if (s) { precos[s.id] = Number($('preco').value.replace(',', '.')) || null; gravar('ads_precos', JSON.stringify(precos)); renderServicos(); }
});
$('servico').addEventListener('input', () => { renderServicos(); renderBanco(); });

// ---------- Tipo de tráfego ----------
const TIPOS = [
  ['pesquisa', 'Rede de Pesquisa', 'Quem procura agora: "barbearia perto de mim".', 'Google Pesquisa', ''],
  ['pmax', 'Performance Max', 'Uma campanha em tudo: Pesquisa, Maps, YouTube, Gmail.', 'Pesquisa · Maps · YouTube · Gmail · Discover', ''],
  ['maps', 'Google Maps / Local', 'Visita na porta: Ligar e Rotas perto da filial.', 'Maps · Pesquisa local',
    'O CSV sai como campanha de Pesquisa. No Google Ads, ligue o Perfil da Empresa (recurso de local) para aparecer no Maps.'],
  ['video', 'YouTube / Display', 'Marca com foto e vídeo curto.', 'YouTube · Sites parceiros',
    'Esse tipo não sai em CSV. Crie no Google Ads e use os textos (botões Copiar), as fotos e o vídeo daqui.']
];
function renderTipos() {
  const atualTipo = $('tipo').value;
  $('tipos').replaceChildren(...TIPOS.map(([id, nome, texto, onde]) => {
    const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'), o = document.createElement('small');
    n.textContent = nome; t.textContent = texto; o.textContent = onde;
    b.className = id === atualTipo ? 'ativa' : ''; b.setAttribute('aria-pressed', id === atualTipo);
    b.append(n, t, o);
    b.onclick = () => { preencher({ tipo: id }); };
    return b;
  }));
  $('dica-tipo').textContent = TIPOS.find(t => t[0] === atualTipo)?.[4] || '';
}

// ---------- Início, revisão e botões ----------
function atualizar() {
  const feito = csvFeito($('servico').value);
  $('csv-feito').hidden = !feito; $('csv-feito').textContent = `📄✅ CSV desta campanha já gerado em ${feito}.`;
  $('avatar').textContent = ($('barbearia').value || 'I')[0].toUpperCase();
  $('r-tipo').textContent = $('tipo').selectedOptions[0].textContent;
  renderTipos();
  $('r-servico').textContent = $('servico').value || '—';
  $('r-objetivo').textContent = $('objetivo').value;
  const pmax = ['pmax','video'].includes($('tipo').value);
  const itens = [
    [linhas('titulos').length >= 3, '3 títulos ou mais'],
    [linhas('descricoes').length >= 2, '2 descrições ou mais'],
    [$('url').value.startsWith('https://'), 'Site com https://'],
    pmax ? [linhas('longos').length >= 1, '1 título longo (Criar)'] : [linhas('keywords').length >= 1, '1 palavra-chave'],
    ...(pmax ? [[!!$('empresa').value.trim(), 'Nome da empresa']] : [])
  ];
  $('revisao').replaceChildren(...itens.map(([ok, t]) => {
    const li = document.createElement('li'); li.textContent = (ok ? '✅ ' : '⬜ ') + t; return li;
  }));
}
$('abrirzap').onclick = () => {
  let n = $('whatsapp').value.replace(/\D/g, '');
  if (n.length < 10) return alert('Preencha o WhatsApp com DDD.');
  if (n.length <= 11) n = '55' + n;
  open(`https://wa.me/${n}?text=${encodeURIComponent('Olá! Quero agendar um horário.')}`, '_blank', 'noopener');
};
$('abririnsta').onclick = () => {
  const u = $('instagram').value.trim().replace(/^@/, '');
  if (!/^[\w.]+$/.test(u)) return alert('Preencha o Instagram.');
  open('https://instagram.com/' + u, '_blank', 'noopener');
};
const modo = m => { document.documentElement.dataset.modo = m; $('modo').textContent = m === 'escuro' ? '☀️' : '🌙'; };
$('modo').onclick = () => { const m = document.documentElement.dataset.modo === 'escuro' ? 'claro' : 'escuro'; modo(m); gravar('ads_modo', m); };
modo(ler('ads_modo') || 'claro');

// ---------- Campanhas salvas (IndexedDB: guarda também as fotos) ----------
let idAtual = null;
const banco = () => new Promise((ok, erro) => {
  const p = indexedDB.open('ads-studio', 1);
  p.onupgradeneeded = () => p.result.createObjectStore('campanhas', { keyPath: 'id' });
  p.onsuccess = () => ok(p.result); p.onerror = () => erro(p.error);
});
async function guardar(modo, acao) {
  const db = await banco();
  return new Promise((ok, erro) => {
    const t = db.transaction('campanhas', modo), pedido = acao(t.objectStore('campanhas'));
    t.oncomplete = () => { db.close(); ok(pedido.result); };
    t.onabort = t.onerror = () => { db.close(); erro(t.error); };
  });
}
const paraBlob = (img, tipo) => new Promise(ok => {
  const c = document.createElement('canvas'), s = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  c.toBlob(ok, tipo, .92);
});
async function deBlob(blob) {
  const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode(); return img;
}
const NAO_SALVAR = ['modelo', 'modelofoto'];
const DA_CAMPANHA = ['pedido','servico','preco','chamada','tag','fotopedido','titulos','longos','descricoes','temas','publico','keywords','negativas'];

async function salvarCampanha(comoNova) {
  try {
    let antiga = !comoNova && idAtual ? await guardar('readonly', s => s.get(idAtual)) : null;
    const sugestao = antiga?.nome || `${$('servico').value || 'Campanha'} - ${new Date().toLocaleDateString('pt-BR')}`;
    const nome = antiga ? antiga.nome : prompt('Nome da campanha:', sugestao)?.trim();
    if (!nome) return;
    const imagens = [];
    for (const f of fotos) {
      f.blob ||= await paraBlob(f.img, 'image/jpeg');
      const { img, ...ajustes } = f;
      imagens.push(ajustes);
    }
    const registro = {
      id: antiga?.id || String(Date.now()), nome, data: Date.now(), tema,
      campos: Object.fromEntries(CAMPOS.filter(c => !NAO_SALVAR.includes(c)).map(c => [c, $(c).value])),
      mostrartag: $('mostrartag').checked, mostrarlogo: $('mostrarlogo').checked,
      youtube: [...youtube], fotos: imagens, logo: logo ? await paraBlob(logo, 'image/png') : null
    };
    await guardar('readwrite', s => s.put(registro));
    idAtual = registro.id;
    $('salvo').hidden = false; $('salvo').textContent = `✓ "${nome}" salva.`;
    await listarCampanhas();
    const botao = $('salvar'); botao.textContent = '✓'; setTimeout(() => botao.textContent = '💾', 1500);
  } catch (err) { alert('Não consegui salvar: ' + (err?.message || 'armazenamento indisponível')); }
}

function limparMidia() {
  fotos.length = 0; youtube.length = 0; $('videos').replaceChildren(); $('ideias').replaceChildren();
  $('aplicado').hidden = true; $('estado').textContent = $('fotoestado').textContent = '';
  ultimoModelo = null;
}

async function abrirCampanha(id) {
  if (!confirm('Abrir esta campanha? O que não foi salvo na tela atual será perdido.')) return;
  try {
    const r = await guardar('readonly', s => s.get(id));
    const imagens = [];
    for (const { blob, ...ajustes } of r.fotos) imagens.push({ ...ajustes, blob, img: await deBlob(blob) });
    const logoSalvo = r.logo ? await deBlob(r.logo) : null;
    limparMidia();
    preencher(r.campos);
    $('mostrartag').checked = r.mostrartag; $('mostrarlogo').checked = r.mostrarlogo;
    fotos.push(...imagens);
    logo = logoSalvo; $('logos').hidden = !logo;
    for (const v of r.youtube) { $('link').value = 'https://youtu.be/' + v; $('addlink').onclick(); }
    idAtual = r.id;
    escolherTema(r.tema); abrir(fotos.length ? 0 : -1); conferir();
    ir('criar');
  } catch (err) { alert('Não consegui abrir: ' + (err?.message || 'erro')); }
}

async function listarCampanhas() {
  let todas = [];
  try { todas = await guardar('readonly', s => s.getAll()); } catch {}
  $('campanhas').replaceChildren(...todas.sort((a, b) => b.data - a.data).map(r => {
    const item = document.createElement('div'), info = document.createElement('p'), n = document.createElement('b'), d = document.createElement('small');
    const abrirB = document.createElement('button'), apagar = document.createElement('button'), botoes = document.createElement('div');
    n.textContent = (csvFeito(r.campos.servico) ? '📄✅ ' : '') + r.nome; d.textContent = ` · ${new Date(r.data).toLocaleDateString('pt-BR')} · ${r.fotos.length} foto(s)`;
    info.append(n, d);
    abrirB.textContent = 'Abrir'; abrirB.onclick = () => abrirCampanha(r.id);
    apagar.textContent = '🗑 Excluir'; apagar.className = 'borda';
    apagar.onclick = async () => {
      if (!confirm(`Excluir a campanha salva "${r.nome}"?`)) return;
      await guardar('readwrite', s => s.delete(r.id));
      if (idAtual === r.id) idAtual = null;
      $('salvo').hidden = true; listarCampanhas();
    };
    botoes.className = 'duas'; botoes.append(abrirB, apagar);
    item.className = 'salva'; item.append(info, botoes);
    return item;
  }));
}

$('salvar').onclick = $('salvar2').onclick = () => salvarCampanha(false);
$('salvarnova').onclick = () => salvarCampanha(true);
$('novacampanha').onclick = () => {
  if (!confirm('Começar outra campanha? Salve antes o que quiser guardar. Os dados da barbearia continuam.')) return;
  limparMidia(); idAtual = null; $('salvo').hidden = true;
  preencher(Object.fromEntries(DA_CAMPANHA.map(c => [c, ''])));
  abrir(-1); ir('criar');
};

// preencher() passa a atualizar também as listas e cartões
const preencherBase = preencher;
preencher = obj => { preencherBase(obj); renderListas(); renderServicos(); renderBanco(); renderImportadas(); };

renderListas(); renderServicos(); renderBanco(); renderImportadas();
escolherTema(temas[ler('ads_tema')] ? ler('ads_tema') : 'noite');
conferir();
ir('inicio');
listarCampanhas();
