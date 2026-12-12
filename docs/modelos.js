// Modelos prontos por serviço. Sem preços, prêmios ou promessas inventadas.
const S = (id, nome, icone, publico, titulos, extras, descricoes, keywords, negativas) =>
  ({ id, nome, icone, publico, titulos, extras, descricoes, keywords, negativas });
const SERVICOS = [
  S('degrade', 'Corte Degradê', '💈', 'Homens 16–40 anos', ['Corte Degradê', 'Degradê na Régua', 'Corte Masculino'], ['Acabamento na Navalha', 'Visual em Dia'],
    ['Corte degradê com acabamento caprichado. Agende no WhatsApp.', 'Degradê baixo, médio ou alto. Escolha o seu e agende.'],
    ['corte degradê', 'barbearia perto de mim', 'corte masculino', 'degradê barbearia'], ['curso', 'emprego', 'como fazer', 'máquina comprar']),
  S('infantil', 'Corte Infantil', '🧒', 'Pais e mães de crianças de 2 a 12 anos', ['Corte Infantil', 'Corte de Menino', 'Barbearia para Crianças'], ['Primeiro Corte', 'Atendimento com Calma'],
    ['Corte infantil com paciência e cuidado. Agende no WhatsApp.', 'Corte de menino na tesoura e na máquina. Chame e agende.'],
    ['corte infantil perto de mim', 'corte de menino barbearia', 'barbearia infantil', 'corte infantil preço'], ['curso', 'emprego', 'brinquedo', 'decoração de festa']),
  S('social', 'Corte Social', '✂️', 'Homens 25–60 anos', ['Corte Social', 'Corte Clássico', 'Corte Masculino'], ['Visual de Trabalho', 'Na Tesoura'],
    ['Corte social alinhado para o dia a dia. Agende no WhatsApp.', 'Acabamento discreto na tesoura e na máquina.'],
    ['corte social masculino', 'barbearia perto de mim', 'corte de cabelo homem'], ['curso', 'emprego', 'como fazer']),
  S('barba', 'Barba', '🧔', 'Homens 20–55 anos com barba', ['Barba Feita', 'Barba Desenhada', 'Barbearia Perto de Você'], ['Barba na Navalha', 'Barba Alinhada'],
    ['Barba desenhada e alinhada. Agende seu horário no WhatsApp.', 'Acabamento na navalha para a sua barba. Chame e agende.'],
    ['fazer a barba', 'barbearia barba', 'aparar barba perto de mim'], ['curso', 'emprego', 'produto para barba', 'minoxidil']),
  S('barboterapia', 'Barboterapia', '🔥', 'Homens 25–55 anos que buscam cuidado', ['Barboterapia', 'Barba com Toalha Quente', 'Um Momento Seu'], ['Cuidado com a Barba', 'Relaxe na Cadeira'],
    ['Barboterapia com toalha quente. Agende no WhatsApp.', 'Cuide da barba e relaxe na cadeira. Chame e agende.'],
    ['barboterapia', 'barba com toalha quente', 'barbearia premium'], ['curso', 'emprego', 'kit comprar']),
  S('platinado', 'Platinado', '⚡', 'Homens 16–35 anos', ['Platinado Masculino', 'Cabelo Platinado', 'Nevou na Barbearia'], ['Mude o Visual', 'Descoloração Masculina'],
    ['Platinado masculino. Chame no WhatsApp e agende seu horário.', 'Quer mudar o visual? Fale com a gente sobre o platinado.'],
    ['platinado masculino', 'descolorir cabelo barbearia', 'nevou cabelo'], ['curso', 'em casa', 'tinta comprar', 'emprego']),
  S('selagem', 'Selagem', '💧', 'Homens 20–40 anos com cabelo volumoso', ['Selagem Masculina', 'Cabelo Sem Volume', 'Alinhe os Fios'], ['Progressiva Masculina', 'Praticidade no Cabelo'],
    ['Selagem para baixar o volume do cabelo. Agende no WhatsApp.', 'Tire dúvidas sobre o seu tipo de fio antes de fechar.'],
    ['selagem masculina', 'progressiva masculina perto', 'tirar volume cabelo homem'], ['produto comprar', 'em casa', 'curso', 'emprego']),
  S('feminino', 'Corte Feminino', '💇‍♀️', 'Mulheres 18–55 anos', ['Corte Feminino', 'Corte de Cabelo', 'Agende Seu Corte'], ['Renove o Visual', 'Horário Marcado'],
    ['Corte feminino com atenção ao seu estilo. Agende no WhatsApp.', 'Renove o visual. Chame e garanta seu horário.'],
    ['corte feminino perto de mim', 'corte de cabelo feminino', 'salão perto de mim'], ['curso', 'emprego', 'peruca']),
  S('combo', 'Combo Rei', '👑', 'Homens 18–45 anos', ['Combo Rei Completo', 'Corte + Barba', 'Corte, Barba, Sobrancelha'], ['Saia Pronto', 'Tudo num Horário'],
    ['Corte, barba e sobrancelha no mesmo horário. Agende.', 'Saia pronto: corte e barba juntos. Chame no WhatsApp.'],
    ['corte e barba', 'combo barbearia', 'corte barba sobrancelha'], ['curso', 'emprego', 'como fazer'])
];
function montarModelo(s, barbearia, cidade, raio) {
  const nome = barbearia.slice(0, 25);
  return {
    empresa: nome,
    titulos: [...s.titulos, 'Agende no WhatsApp', nome, cidade && `Barbearia em ${cidade}`].filter(t => t && t.length <= 30),
    longos: [`${s.nome}${cidade ? ' em ' + cidade : ''}: agende pelo WhatsApp`].filter(t => t.length <= 90),
    descricoes: s.descricoes,
    keywords: cidade ? [...s.keywords, `barbearia ${cidade.toLowerCase()}`] : s.keywords,
    temas: s.keywords,
    negativas: s.negativas,
    publico: [s.publico, `Raio de ${raio || 5} km da unidade`]
  };
}
