import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { API_BASE } from '../../services/api.js';
import { waLink, budgetLabel } from '../../services/helpers.js';
import styles from './AiChatWidget.module.css';

const HIDDEN_PATHS = ['/login', '/registro', '/registro/rol', '/recuperar'];

function getSuggestions(rol) {
  if (rol === 'trabajador') {
    return [
      '¿Qué chambas activas hay hoy?',
      'Resumen de mis postulaciones',
      '¿Qué colonias y oficios cubren?',
    ];
  }
  if (rol === 'admin') {
    return [
      'Resumen de pendientes en la plataforma',
      'Electricistas verificados en el Centro',
    ];
  }
  return [
    'Busco electricista verificado en el Centro',
    'Tengo una fuga de agua en el baño',
    '¿Qué oficios hay en Tlapa?',
  ];
}

// Renderiza **negritas**, _cursivas_ y listas simples de forma segura sin HTML crudo.
function renderInline(text, keyPrefix) {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return <strong key={`${keyPrefix}-${i}`}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
      return <em key={`${keyPrefix}-${i}`}>{tok.slice(1, -1)}</em>;
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return <code key={`${keyPrefix}-${i}`} className={styles.inlineCode}>{tok.slice(1, -1)}</code>;
    }
    return <span key={`${keyPrefix}-${i}`}>{tok}</span>;
  });
}

function RichMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className={styles.richText}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className={styles.spacer} />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className={styles.bulletLine}>
              <span>•</span>
              <span>{renderInline(trimmed.slice(2), `b-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx} className={styles.textLine}>{renderInline(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export default function AiChatWidget() {
  const { user, token } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const storageKey = `mc_chat_${user?.id || 'guest'}`;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [aiMeta, setAiMeta] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      setMessages(saved ? JSON.parse(saved) : []);
    } catch {
      setMessages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-24)));
    } catch { /* ignore quota */ }
  }, [messages, storageKey]);

  useEffect(() => {
    if (!open || aiMeta) return;
    fetch(`${API_BASE}/chat/status`)
      .then((r) => r.json())
      .then(setAiMeta)
      .catch(() => {});
  }, [open, aiMeta]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, statusMsg, open]);

  if (HIDDEN_PATHS.includes(pathname)) return null;

  const isWorkerProfileMobile = pathname.startsWith('/trabajador/') && pathname !== '/trabajador/perfil';

  const sendMessage = async (textOverride) => {
    const clean = (textOverride ?? input).trim();
    if (!clean || streaming) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: clean };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: 'assistant', content: '', cards: [] },
    ]);
    if (!textOverride) setInput('');
    setStreaming(true);
    setStatusMsg('Pensando...');

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          context: { path: pathname },
        }),
      });

      if (!res.ok) {
        let errText = 'No se pudo conectar con el asistente';
        try {
          const data = await res.json();
          if (data?.error) errText = data.error;
        } catch { /* ignore */ }
        throw new Error(errText);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const raw of events) {
          const line = raw.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          let evt;
          try {
            evt = JSON.parse(line.slice(6));
          } catch {
            continue;
          }

          if (evt.type === 'status') {
            setStatusMsg(evt.message);
          } else if (evt.type === 'meta') {
            setAiMeta((prev) => ({ ...(prev || {}), ...evt }));
          } else if (evt.type === 'text') {
            setStatusMsg('');
            setMessages((prev) => prev.map((m) => (
              m.id === assistantId ? { ...m, content: m.content + (evt.delta || '') } : m
            )));
          } else if (evt.type === 'cards') {
            setMessages((prev) => prev.map((m) => (
              m.id === assistantId
                ? { ...m, cards: [...(m.cards || []), { kind: evt.kind, data: evt.data }] }
                : m
            )));
          } else if (evt.type === 'error') {
            setMessages((prev) => prev.map((m) => (
              m.id === assistantId
                ? { ...m, content: m.content || `⚠️ ${evt.error || 'Error al responder'}` }
                : m
            )));
          }
        }
      }
    } catch (err) {
      setMessages((prev) => prev.map((m) => (
        m.id === assistantId ? { ...m, content: `⚠️ ${err.message}` } : m
      )));
    } finally {
      setStreaming(false);
      setStatusMsg('');
    }
  };

  const handleUseDraft = (draft) => {
    if (!user) {
      setOpen(false);
      navigate('/login');
      return;
    }
    if (user.rol !== 'cliente') {
      setMessages((prev) => [
        ...prev,
        {
          id: `info-${Date.now()}`,
          role: 'assistant',
          content: 'Solo las cuentas con rol **Cliente** pueden publicar chambas. Inicia sesión como cliente para usar este borrador.',
          cards: [],
        },
      ]);
      return;
    }
    setOpen(false);
    navigate('/cliente/publicar', { state: { draft } });
  };

  const handleOpenLink = (to) => {
    if (window.innerWidth <= 768) setOpen(false);
    navigate(to);
  };

  const clearChat = () => {
    setMessages([]);
    sessionStorage.removeItem(storageKey);
  };

  const suggestions = getSuggestions(user?.rol);

  return (
    <>
      {!open && (
        <button
          type="button"
          className={`${styles.fab} ${isWorkerProfileMobile ? styles.fabHigh : ''}`}
          onClick={() => setOpen(true)}
          aria-label="Abrir asistente IA de Mis Chambitas"
        >
          <span className={styles.fabIcon} aria-hidden="true">🤖</span>
          <span className={styles.fabBadge}>IA</span>
        </button>
      )}

      {open && (
        <section className={styles.panel} aria-label="Asistente IA Mis Chambitas">
          <header className={styles.header}>
            <div className={styles.headerTitle}>
              <span className={styles.botAvatar}>🤖</span>
              <div>
                <strong>ChambiBot IA</strong>
                <span className={styles.headerSub}>
                  {aiMeta?.mode === 'gemini' || aiMeta?.configured
                    ? 'Asistente Gemini · Mis Chambitas'
                    : 'Asistente inteligente · Mis Chambitas'}
                </span>
              </div>
            </div>
            <div className={styles.headerBtns}>
              {messages.length > 0 && (
                <button type="button" className={styles.iconBtn} onClick={clearChat} title="Nueva conversación">
                  🗑️
                </button>
              )}
              <button type="button" className={styles.iconBtn} onClick={() => setOpen(false)} aria-label="Cerrar chat">
                ✕
              </button>
            </div>
          </header>

          <div className={styles.body}>
            {messages.length === 0 ? (
              <div className={styles.welcome}>
                <p className={styles.welcomeTitle}>
                  ¡Hola{user?.nombre ? `, ${user.nombre.split(' ')[0]}` : ''}! 👋
                </p>
                <p className={styles.welcomeText}>
                  Soy tu asistente en <strong>Mis Chambitas</strong>. Pregúntame por trabajadores disponibles en Tlapa, chambas activas o describe un problema para preparar tu solicitud.
                </p>
                <div className={styles.chips}>
                  {suggestions.map((s) => (
                    <button key={s} type="button" className={styles.chip} onClick={() => sendMessage(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`${styles.msgRow} ${m.role === 'user' ? styles.msgUser : styles.msgBot}`}>
                  <div className={styles.bubble}>
                    {m.role === 'user' ? (
                      <span>{m.content}</span>
                    ) : (
                      <>
                        {m.content ? <RichMessage text={m.content} /> : (streaming ? <span className={styles.typing}>...</span> : null)}
                        {m.cards?.map((cardGroup, gi) => (
                          <div key={gi} className={styles.cardsWrap}>
                            {cardGroup.kind === 'workers' && cardGroup.data.map((w) => {
                              const wa = waLink(w.telefono, `Hola ${w.nombre}, te encontré en Mis Chambitas.`);
                              return (
                                <div key={w.id} className={styles.miniCard}>
                                  <div className={styles.miniTop}>
                                    <strong>{w.nombre} {w.nivel_verificacion === 'verificado' ? '✅' : ''}</strong>
                                    <span className={styles.miniRating}>★ {Number(w.calificacion_promedio || 0).toFixed(1)}</span>
                                  </div>
                                  <div className={styles.miniMeta}>
                                    <span>{w.categoria}</span>
                                    {w.colonia && <span>📍 {w.colonia}</span>}
                                    {w.precio_visita && <span>Visita ${w.precio_visita}</span>}
                                  </div>
                                  <div className={styles.miniActions}>
                                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleOpenLink(`/trabajador/${w.id}`)}>
                                      Ver perfil
                                    </button>
                                    {wa && (
                                      <a href={wa} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                                        WhatsApp
                                      </a>
                                    )}
                                  </div>
                                </div>
                              );
                            })}

                            {cardGroup.kind === 'jobs' && cardGroup.data.map((j) => (
                              <div key={j.id} className={styles.miniCard}>
                                <div className={styles.miniTop}>
                                  <strong>{j.titulo}</strong>
                                  {j.urgencia === 'urgente' && <span className="badge badge-danger">⚡ Urgente</span>}
                                </div>
                                <div className={styles.miniMeta}>
                                  <span>{j.categoria}</span>
                                  {j.colonia && <span>📍 {j.colonia}</span>}
                                  <span>💰 {budgetLabel(j)}</span>
                                </div>
                                <div className={styles.miniActions}>
                                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleOpenLink(`/trabajo/${j.id}`)}>
                                    Ver detalle →
                                  </button>
                                </div>
                              </div>
                            ))}

                            {cardGroup.kind === 'draft' && cardGroup.data && (
                              <div className={`${styles.miniCard} ${styles.draftCard}`}>
                                <div className={styles.miniTop}>
                                  <strong>📝 Borrador listo</strong>
                                  <span className="badge badge-primary">{cardGroup.data.categoria}</span>
                                </div>
                                <p className={styles.draftTitle}>{cardGroup.data.titulo}</p>
                                <p className={styles.draftDesc}>{cardGroup.data.descripcion}</p>
                                <div className={styles.miniMeta}>
                                  {cardGroup.data.colonia && <span>📍 {cardGroup.data.colonia}</span>}
                                  <span>Urgencia: {cardGroup.data.urgencia}</span>
                                </div>
                                <div className={styles.miniActions}>
                                  <button type="button" className="btn btn-primary btn-sm btn-full" onClick={() => handleUseDraft(cardGroup.data)}>
                                    📋 Llenar formulario de chamba
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            {statusMsg && <div className={styles.statusPill}>⏳ {statusMsg}</div>}
            <div ref={endRef} />
          </div>

          <form
            className={styles.footer}
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              className={styles.input}
              placeholder="Escribe tu duda o qué servicio buscas..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={streaming}
              maxLength={500}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={streaming || !input.trim()}>
              {streaming ? '...' : 'Enviar'}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
