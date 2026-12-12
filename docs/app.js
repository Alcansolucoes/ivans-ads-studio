const $ = id => document.getElementById(id);
const CAMPOS = ['pedido','tipo','barbearia','empresa','servico','local','orcamento','raio','url','modelo','titulos','longos','descricoes','temas','publico','keywords','negativas'];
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
  const pmax = $('tipo').value === 'pmax';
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
  return a;
}
$('tipo').addEventListener('change', conferir);

// Importa o arquivo de dados do projeto
$('importar').onchange = async e => {
  try {
    const bruto = JSON.parse(await e.target.files[0].text());
    const d = bruto.colecoes.campanhas[0].dados;
    const todas = [d.campanha, ...(d.campanhas || [])].filter(Boolean);
    const usar = c => {
      const f = (d.filiais || []).find(f => f.id === c.filialId) || {};
      preencher({
        tipo: 'pesquisa', barbearia: d.barbearia, empresa: d.barbearia, servico: c.nome.split('—')[0].replace('Campanha', '').trim(),
        local: f.endereco, orcamento: c.orcamentoDia, raio: c.raioKm,
        titulos: c.titulos.map(t => t.trim()), descricoes: c.descricoes,
        keywords: c.keywords, negativas: c.negativas
      });
    };
    $('salvas').replaceChildren(...todas.map(c => {
      const b = document.createElement('button');
      b.className = 'alt'; b.textContent = c.nome; b.onclick = () => usar(c);
      return b;
    }));
    usar(todas[0]);
  } catch { alert('Não consegui ler esse arquivo.'); }
};

$('gerar').onclick = async () => {
  const chave = $('chave').value.trim();
  if (!chave) { $('config').open = true; $('estado').textContent = 'Cole sua chave do Gemini.'; return; }
  if (!$('pedido').value.trim()) { $('estado').textContent = 'Fale ou digite o que quer anunciar.'; return; }
  const txt = { type: 'STRING' }, num = { type: 'NUMBER' }, lista = { type: 'ARRAY', items: txt };
  const props = { tipo: { type: 'STRING', enum: ['pmax', 'pesquisa'] }, barbearia: txt, empresa: txt, servico: txt, local: txt, url: txt,
    orcamento: num, raio: num, ideias: lista, titulos: lista, longos: lista, descricoes: lista, temas: lista, publico: lista, keywords: lista, negativas: lista };
  const atuais = Object.fromEntries(['tipo','barbearia','servico','local','orcamento','raio','url'].map(i => [i, $(i).value]));
  const prompt = `Você é gestor de tráfego pago. Preencha uma campanha do Google Ads em português do Brasil a partir do direcionamento.
Direcionamento: ${$('pedido').value}
Dados já preenchidos (o direcionamento tem prioridade): ${JSON.stringify(atuais)}
Regras: se barbearia, local ou url não forem conhecidos, devolva texto vazio; se orcamento ou raio não forem conhecidos, devolva 0. Se o tipo não for dito, use pmax.
empresa: até 25 caracteres. titulos: 12, até 30 caracteres, ao menos um com até 15. longos: 4, até 90. descricoes: 4, até 90, ao menos uma com até 60.
temas: 10 temas de pesquisa. publico: 4 linhas. keywords: 12. negativas: 10. ideias: 3 ideias de campanha, incluindo um roteiro curto de vídeo.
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
const AJUSTES = ['formato','zoom','x','y','brilho','contraste','saturacao','texto'];
const novo = img => ({ img, formato: '1200x628', zoom: 1, x: .5, y: .5, brilho: 1, contraste: 1, saturacao: 1, texto: '', giro: 0 });

$('fotos').onchange = async e => {
  const arquivos = [...e.target.files];
  e.target.value = '';
  if (fotos.length + arquivos.length > 3) alert('São no máximo 3 imagens.');
  for (const f of arquivos.slice(0, 3 - fotos.length)) {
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
    return m;
  }));
  if (i < 0) return;
  AJUSTES.forEach(k => $(k).value = fotos[i][k]);
  const img = fotos[i].img;
  $('pequena').textContent = Math.min(img.naturalWidth, img.naturalHeight) < 600 ? 'Foto pequena: pode ficar borrada. Use uma maior.' : '';
  desenhar();
}

function desenhar() {
  const f = fotos[atual], c = $('tela'), ctx = c.getContext('2d', { willReadFrequently: true });
  const [W, H] = f.formato.split('x').map(Number);
  c.width = W; c.height = H;
  const deitada = f.giro % 180 !== 0;
  const iw = deitada ? f.img.naturalHeight : f.img.naturalWidth;
  const ih = deitada ? f.img.naturalWidth : f.img.naturalHeight;
  const s = Math.max(W / iw, H / ih) * f.zoom;
  ctx.save();
  ctx.translate((W - iw * s) * f.x + iw * s / 2, (H - ih * s) * f.y + ih * s / 2);
  ctx.rotate(f.giro * Math.PI / 180);
  ctx.drawImage(f.img, -f.img.naturalWidth * s / 2, -f.img.naturalHeight * s / 2, f.img.naturalWidth * s, f.img.naturalHeight * s);
  ctx.restore();
  // Ajuste de cor pixel a pixel (ctx.filter não funciona em todo iPhone)
  if (f.brilho !== 1 || f.contraste !== 1 || f.saturacao !== 1) {
    const d = ctx.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const cinza = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2];
      for (let k = 0; k < 3; k++) {
        const v = cinza + (p[i + k] - cinza) * f.saturacao;
        p[i + k] = (v * f.brilho - 128) * f.contraste + 128;
      }
    }
    ctx.putImageData(d, 0, 0);
  }
  if (f.texto) {
    let t = 72; ctx.textAlign = 'center';
    do { ctx.font = `bold ${t}px system-ui, sans-serif`; t -= 2; } while (ctx.measureText(f.texto).width > W - 80 && t > 20);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, H - 160, W, 160);
    ctx.fillStyle = '#fff'; ctx.fillText(f.texto, W / 2, H - 55);
  }
}

AJUSTES.forEach(k => $(k).addEventListener('input', () => {
  fotos[atual][k] = k === 'formato' || k === 'texto' ? $(k).value : Number($(k).value);
  desenhar();
}));
$('girar').onclick = () => { fotos[atual].giro = (fotos[atual].giro + 90) % 360; desenhar(); };
$('remover').onclick = () => { fotos.splice(atual, 1); abrir(fotos.length - 1); };

// Arrastar para enquadrar
let ultimo = null;
$('tela').onpointerdown = e => { ultimo = e; $('tela').setPointerCapture(e.pointerId); };
$('tela').onpointerup = $('tela').onpointercancel = () => ultimo = null;
$('tela').onpointermove = e => {
  if (!ultimo) return;
  const f = fotos[atual], c = $('tela'), escala = c.width / c.clientWidth;
  const deitada = f.giro % 180 !== 0;
  const iw = deitada ? f.img.naturalHeight : f.img.naturalWidth, ih = deitada ? f.img.naturalWidth : f.img.naturalHeight;
  const s = Math.max(c.width / iw, c.height / ih) * f.zoom;
  const mover = (k, delta, sobra) => { if (sobra > 1) f[k] = Math.min(1, Math.max(0, f[k] - delta / sobra)); $(k).value = f[k]; };
  mover('x', (e.clientX - ultimo.clientX) * escala, iw * s - c.width);
  mover('y', (e.clientY - ultimo.clientY) * escala, ih * s - c.height);
  ultimo = e; desenhar();
};

function salvar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const jpg = () => new Promise(ok => $('tela').toBlob(ok, 'image/jpeg', .9));
$('baixar').onclick = async () => salvar(await jpg(), `anuncio-${atual + 1}-${fotos[atual].formato}.jpg`);
$('todos').onclick = async () => {
  const f = fotos[atual], antes = f.formato;
  for (const formato of ['1200x628', '1200x1200', '960x1200']) {
    f.formato = formato; desenhar();
    salvar(await jpg(), `anuncio-${atual + 1}-${formato}.jpg`);
    await new Promise(ok => setTimeout(ok, 400));
  }
  f.formato = antes; desenhar();
};

// Logo: cabe inteiro no quadro, sem cortar
let logo = null;
$('logo').onchange = async e => {
  const img = new Image();
  img.src = URL.createObjectURL(e.target.files[0]);
  try { await img.decode(); logo = img; $('logos').hidden = false; } catch { alert('Logo não suportado.'); }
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
  b.textContent = 'Remover vídeo'; b.className = 'alt'; b.onclick = () => { div.remove(); aoRemover?.(); };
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
$('csv').onclick = () => {
  const pmax = $('tipo').value === 'pmax';
  const t = linhas('titulos'), d = linhas('descricoes'), l = linhas('longos'), k = linhas('keywords');
  const url = $('url').value.trim();
  if (conferir().length) return alert('Corrija os avisos em vermelho antes de exportar.');
  if (t.length < 3 || d.length < 2) return alert('Precisa de 3 títulos e 2 descrições.');
  if (pmax && (!l.length || !$('empresa').value.trim() || !t.some(x => x.length <= 15) || !d.some(x => x.length <= 60)))
    return alert('Performance Max pede: nome da empresa, 1 título longo, 1 título com até 15 letras e 1 descrição com até 60.');
  if (!pmax && !k.length) return alert('Precisa de 1 palavra-chave.');
  if (!url.startsWith('https://')) return alert('Informe a URL do seu site, começando com https://');
  const campanha = `${$('barbearia').value || $('empresa').value || 'Barbearia'} - ${$('servico').value}`, grupo = $('servico').value;
  const base = { Campaign: campanha, 'Campaign Type': pmax ? 'Performance Max' : 'Search', 'Campaign Daily Budget': $('orcamento').value, 'Campaign Status': 'Paused' };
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
  salvar(new Blob(['﻿' + csv], { type: 'text/csv' }), 'campanha-google-ads.csv');
};
conferir();
