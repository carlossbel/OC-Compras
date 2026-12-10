import { useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import Topbar from "../components/Topbar";
import Icon from "../components/Icon";
import GlassDropdown from "../components/GlassDropdown";
import CrolSelect from "../components/CrolSelect";
import DetalleOC from "../components/DetalleOC";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { puedeVerPendientes, comparteePendientes, notasVisibles } from "../constants/usuarios";
import { crearNota, actualizarNota, eliminarNota } from "../services/ocService";
import { fmtFecha } from "../utils/format";

const URGENCIAS = [
  { value: "alta", label: "🔴 Urgente", color: "#ef4444" },
  { value: "media", label: "🟡 Media", color: "#f59e0b" },
  { value: "baja", label: "🟢 Baja", color: "#10b981" },
];
const URG = Object.fromEntries(URGENCIAS.map((u) => [u.value, u]));
const PESO = { alta: 0, media: 1, baja: 2 };

function esURL(s) {
  return /^https?:\/\//i.test((s || "").trim());
}
function fechaNota(n) {
  try {
    if (n.creadoEn?.toDate) return n.creadoEn.toDate().toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
  } catch {}
  return "";
}

export default function Notas() {
  const { notas, ordenes } = useData();
  const { user } = useAuth();

  const [texto, setTexto] = useState("");
  const [urgencia, setUrgencia] = useState("media");
  const [referencia, setReferencia] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [verOC, setVerOC] = useState(null);
  // Edición en línea de una nota existente.
  const [editId, setEditId] = useState(null);
  const [eTexto, setETexto] = useState("");
  const [eUrg, setEUrg] = useState("media");
  const [eRef, setERef] = useState("");

  // CROLs existentes en la BD (para autocompletar y vincular).
  const ordenPorCrol = useMemo(() => {
    const m = {};
    for (const o of ordenes) { const c = (o.crol || "").toString().trim(); if (c && !m[c]) m[c] = o; }
    return m;
  }, [ordenes]);
  const croles = useMemo(() => Object.keys(ordenPorCrol).sort((a, b) => a.localeCompare(b, "es", { numeric: true })), [ordenPorCrol]);

  if (!puedeVerPendientes(user?.nombre)) return <Navigate to="/" replace />;

  // Solo los pendientes que este usuario puede ver (su libreta).
  const visibles = useMemo(() => notasVisibles(notas, user?.nombre), [notas, user]);
  const compartida = comparteePendientes(user?.nombre);

  const ordenadas = useMemo(() => {
    return [...visibles].sort((a, b) => {
      if (!!a.hecho !== !!b.hecho) return a.hecho ? 1 : -1;         // pendientes primero
      const pa = PESO[a.urgencia] ?? 1, pb = PESO[b.urgencia] ?? 1;
      if (pa !== pb) return pa - pb;                                 // urgencia
      return 0;                                                      // ya viene por fecha desc
    });
  }, [visibles]);

  const agregar = async () => {
    const t = texto.trim();
    if (!t) return;
    setGuardando(true);
    try {
      await crearNota({ texto: t, urgencia, referencia, autor: user?.nombre || "" });
      setTexto(""); setReferencia(""); setUrgencia("media");
    } catch (e) { console.error(e); alert("No se pudo guardar la nota (revisa las reglas de Firestore)."); }
    finally { setGuardando(false); }
  };

  const toggle = (n) => actualizarNota(n.id, { hecho: !n.hecho });
  const borrar = (n) => { if (confirm("¿Eliminar esta nota?")) eliminarNota(n.id); };

  const empezarEdit = (n) => { setEditId(n.id); setETexto(n.texto || ""); setEUrg(n.urgencia || "media"); setERef(n.referencia || ""); };
  const cancelarEdit = () => setEditId(null);
  const guardarEdit = async () => {
    const t = eTexto.trim();
    if (!t) return;
    try { await actualizarNota(editId, { texto: t, urgencia: eUrg, referencia: (eRef || "").trim(), editadoPor: user?.nombre || "" }); setEditId(null); }
    catch (e) { console.error(e); alert("No se pudo editar la nota."); }
  };

  const pendientesCount = visibles.filter((n) => !n.hecho).length;

  return (
    <>
      <Topbar title="Pendientes" />
      <div className="content" style={{ maxWidth: 920 }}>
        <p className="td-mut" style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="notebook" size={16} style={{ color: "#f59e0b" }} />
          {compartida ? "Libreta de pendientes compartida." : "Tus pendientes personales. Solo tú los ves."} {pendientesCount} pendiente{pendientesCount === 1 ? "" : "s"}.
        </p>

        {/* Nueva nota */}
        <div className="card nota-nueva" style={{ marginBottom: 18 }}>
          <div className="section-title" style={{ margin: "0 0 12px", display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="plus" size={16} /> Nueva nota
          </div>
          <div className="field">
            <label>CROL / vínculo <span className="td-mut" style={{ fontWeight: 400 }}>· opcional</span></label>
            <CrolSelect
              value={referencia}
              onChange={setReferencia}
              croles={croles}
              clientePorCrol={Object.fromEntries(croles.map((c) => [c, ordenPorCrol[c]?.cliente || ""]))}
            />
          </div>
          <div className="field" style={{ marginTop: 10 }}>
            <label>Comentario</label>
            <textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe el pendiente o comentario…" />
          </div>
          <div className="field" style={{ marginTop: 10 }}>
            <label>Urgencia</label>
            <GlassDropdown value={urgencia} onChange={setUrgencia} options={URGENCIAS} />
          </div>
          <div className="form-actions" style={{ justifyContent: "flex-end", marginTop: 14 }}>
            <button className="btn btn-primary" onClick={agregar} disabled={!texto.trim() || guardando}>
              <Icon name="plus" size={15} /> {guardando ? "Guardando…" : "Agregar pendiente"}
            </button>
          </div>
        </div>

        {/* Lista */}
        {ordenadas.length === 0 ? (
          <div className="card empty"><Icon name="notebook" size={40} strokeWidth={1.4} style={{ opacity: .5, marginBottom: 8, color: "#f59e0b" }} /><div>Sin pendientes por ahora.</div></div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {ordenadas.map((n) => {
              const u = URG[n.urgencia] || URG.media;
              const editando = editId === n.id;
              return (
                <div key={n.id} className={`card nota-card ${n.hecho ? "hecho" : ""}`} style={{ borderLeft: `4px solid ${(editando ? URG[eUrg] : u).color}` }}>
                  {editando ? (
                    <div>
                      <div className="field" style={{ marginBottom: 10 }}>
                        <label>CROL / vínculo <span className="td-mut" style={{ fontWeight: 400 }}>· opcional</span></label>
                        <CrolSelect value={eRef} onChange={setERef} croles={croles} clientePorCrol={Object.fromEntries(croles.map((c) => [c, ordenPorCrol[c]?.cliente || ""]))} />
                      </div>
                      <div className="field" style={{ marginBottom: 10 }}>
                        <label>Comentario</label>
                        <textarea rows={3} value={eTexto} onChange={(e) => setETexto(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Urgencia</label>
                        <GlassDropdown value={eUrg} onChange={setEUrg} options={URGENCIAS} />
                      </div>
                      <div className="form-actions" style={{ justifyContent: "flex-end", marginTop: 12 }}>
                        <button className="btn btn-outline" onClick={cancelarEdit}>Cancelar</button>
                        <button className="btn btn-primary" onClick={guardarEdit} disabled={!eTexto.trim()}><Icon name="check" size={15} /> Guardar</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <button type="button" className="nota-check" onClick={() => toggle(n)} title={n.hecho ? "Marcar pendiente" : "Marcar hecho"}>
                        <Icon name={n.hecho ? "checkCircle" : "circle"} size={20} style={n.hecho ? { color: "#10b981" } : { color: "var(--muted)" }} />
                      </button>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="nota-texto">{n.texto}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
                          <span className="chip" style={{ background: u.color, color: "#fff", fontSize: 11 }}>{u.label}</span>
                          {n.referencia && (
                            ordenPorCrol[(n.referencia || "").trim()]
                              ? <button type="button" className="chip soft" style={{ fontSize: 11, cursor: "pointer", border: "none" }} onClick={() => setVerOC(ordenPorCrol[n.referencia.trim()])} title="Abrir la orden"><Icon name="file" size={12} /> CROL {n.referencia}</button>
                              : esURL(n.referencia)
                                ? <a href={n.referencia} target="_blank" rel="noopener noreferrer" className="pdf-link"><Icon name="file" size={14} /> Ver vínculo</a>
                                : <span className="chip soft" style={{ fontSize: 11 }}><Icon name="list" size={12} /> {n.referencia}</span>
                          )}
                          <span className="td-mut" style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Icon name="user" size={12} /> {n.autor || "—"}{fechaNota(n) ? ` · ${fechaNota(n)}` : ""}
                            {n.editadoPor && n.editadoPor !== n.autor ? ` · editó ${n.editadoPor}` : ""}
                          </span>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button type="button" className="icon-btn sm" title="Editar" onClick={() => empezarEdit(n)}>
                          <Icon name="edit" size={13} />
                        </button>
                        <button type="button" className="icon-btn-del sm" title="Eliminar" onClick={() => borrar(n)}>
                          <Icon name="trash" size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {verOC && <DetalleOC oc={verOC} onClose={() => setVerOC(null)} />}
    </>
  );
}
