'use client';

import React, { useState } from 'react';

export default function AdsStudioPage() {
  const [service, setService] = useState('Corte Degrade + Barba');
  const [city, setCity] = useState('Cafelandia - PR');
  const [campaignType, setCampaignType] = useState('Rede de Pesquisa (Search)');
  const [differential, setDifferential] = useState('Atendimento com hora marcada no Centro, ambiente climatizado e acabamento na navalha');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function handleGenerate() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/generate-ad', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service, city, differential, campaignType }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Erro ao gerar campanha');
      setResult(data.adData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0c0d0c', color: '#f4f4f0', fontFamily: 'sans-serif', padding: '24px' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto' }}>
        <header style={{ borderBottom: '1px solid #2b332b', paddingBottom: '16px', marginBottom: '24px' }}>
          <span style={{ color: '#d4af37', fontSize: '12px', fontWeight: 'bold', letterSpacing: '2px' }}>
            IVAN&apos;S BARBERSHOP &bull; PAINEL IA
          </span>
          <h1 style={{ margin: '6px 0 0', fontSize: '26px' }}>Gerador de Campanhas Google Ads</h1>
        </header>

        <div style={{ display: 'grid', gap: '16px', background: '#151815', padding: '20px', borderRadius: '12px', border: '1px solid #2b332b' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: '#a3b1a3', marginBottom: '6px' }}>Tipo de Campanha</label>
            <select
              value={campaignType}
              onChange={(e) => setCampaignType(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0c0d0c', color: '#fff', border: '1px solid #384438' }}
            >
              <option>Rede de Pesquisa (Search)</option>
              <option>Google Maps / Local</option>
              <option>Performance Max (PMax)</option>
              <option>YouTube Shorts / Display</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: '#a3b1a3', marginBottom: '6px' }}>Servico em Destaque</label>
              <input
                value={service}
                onChange={(e) => setService(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0c0d0c', color: '#fff', border: '1px solid #384438' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: '#a3b1a3', marginBottom: '6px' }}>Cidade / Regiao</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0c0d0c', color: '#fff', border: '1px solid #384438' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', color: '#a3b1a3', marginBottom: '6px' }}>Diferenciais da Barbearia</label>
            <textarea
              rows={2}
              value={differential}
              onChange={(e) => setDifferential(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0c0d0c', color: '#fff', border: '1px solid #384438' }}
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading}
            style={{
              padding: '14px',
              borderRadius: '8px',
              border: 'none',
              background: '#d4af37',
              color: '#0c0d0c',
              fontWeight: 'bold',
              fontSize: '15px',
              cursor: 'pointer'
            }}
          >
            {loading ? 'A gerar campanha com IA...' : 'Gerar Anuncio Completo com IA'}
          </button>

          {error && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#3a1515', color: '#ff9b9b', fontSize: '14px' }}>
              Erro: {error}
            </div>
          )}
        </div>

        {result && (
          <div style={{ marginTop: '24px', display: 'grid', gap: '16px' }}>
            <section style={{ background: '#151815', padding: '18px', borderRadius: '12px', border: '1px solid #2b332b' }}>
              <h3 style={{ color: '#d4af37', marginTop: 0 }}>Titulos (Headlines - max 30 caracteres)</h3>
              <ul>
                {result.headlines?.map((h, i) => <li key={i} style={{ marginBottom: '6px' }}>{h} <small style={{ color: '#888' }}>({h.length} chars)</small></li>)}
              </ul>
            </section>

            <section style={{ background: '#151815', padding: '18px', borderRadius: '12px', border: '1px solid #2b332b' }}>
              <h3 style={{ color: '#d4af37', marginTop: 0 }}>Descricoes (max 90 caracteres)</h3>
              <ul>
                {result.descriptions?.map((d, i) => <li key={i} style={{ marginBottom: '6px' }}>{d} <small style={{ color: '#888' }}>({d.length} chars)</small></li>)}
              </ul>
            </section>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <section style={{ background: '#151815', padding: '18px', borderRadius: '12px', border: '1px solid #2b332b' }}>
                <h3 style={{ color: '#6ee7b7', marginTop: 0 }}>Palavras-Chave</h3>
                <ul>
                  {result.keywords?.map((k, i) => <li key={i}>{k}</li>)}
                </ul>
              </section>

              <section style={{ background: '#151815', padding: '18px', borderRadius: '12px', border: '1px solid #2b332b' }}>
                <h3 style={{ color: '#fca5a5', marginTop: 0 }}>Palavras Negativas</h3>
                <ul>
                  {result.negative_keywords?.map((n, i) => <li key={i}>{n}</li>)}
                </ul>
              </section>
            </div>

            <section style={{ background: '#151815', padding: '18px', borderRadius: '12px', border: '1px solid #2b332b' }}>
              <h3 style={{ color: '#d4af37', marginTop: 0 }}>Skills / Publicos Recomendados</h3>
              <ul>
                {result.audience_skills?.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
              <h4 style={{ color: '#a3b1a3', marginBottom: '6px' }}>Prompt para Foto do Anuncio</h4>
              <code style={{ display: 'block', background: '#0c0d0c', padding: '10px', borderRadius: '8px', fontSize: '13px' }}>
                {result.image_prompt}
              </code>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
