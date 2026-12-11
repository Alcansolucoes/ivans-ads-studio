import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
  try {
    const {
      service = 'Corte Degrade e Barba',
      city = 'Cafelandia - PR',
      differential = 'Atendimento com hora marcada, ambiente climatizado e acabamento na navalha',
      campaignType = 'Rede de Pesquisa (Search)',
    } = await req.json();

    const prompt = `
      Voce e um gestor de trafego pago especialista em negocios locais e barbearias.
      Crie uma estrutura completa de campanha de ${campaignType} no Google Ads para a Ivan's BarberShop, localizada no Centro de ${city}.
      Servico em destaque: ${service}.
      Diferenciais: ${differential}.

      Regras obrigatorias do Google Ads:
      - Titulos (headlines) devem ter NO MAXIMO 30 caracteres cada.
      - Descricoes (descriptions) devem ter NO MAXIMO 90 caracteres cada.

      Retorne APENAS um JSON valido com esta estrutura exata:
      {
        "headlines": ["5 titulos curtos e magneticos com ate 30 caracteres"],
        "descriptions": ["3 descricoes persuasivas com chamada para agendamento, ate 90 caracteres"],
        "keywords": ["8 palavras-chave de fundo de funil (ex: barbearia perto de mim, corte masculino cafelandia)"],
        "negative_keywords": ["6 palavras-chave negativas para evitar cliques curiosos (ex: curso, gratis, vaga)"],
        "audience_skills": ["4 interesses, habitos ou publicos-alvo recomendados"],
        "image_prompt": "Descricao detalhada em ingles para gerar uma foto publicitaria realista desse servico na barbearia"
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const adData = JSON.parse(response.text);
    return NextResponse.json({ success: true, adData });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
