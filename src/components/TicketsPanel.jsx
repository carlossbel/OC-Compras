import { useState, useMemo, useRef } from "react";
import Icon from "./Icon";
import GlassDropdown from "./GlassDropdown";
import CrolSelect from "./CrolSelect";
import DetalleOC from "./DetalleOC";
import Modal from "./Modal";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { DESTINATARIOS_TICKET, atiendeTickets } from "../constants/usuarios";
import { crearTicket, actualizarTicket, eliminarTicket } from "../services/ocService";

const URGENCIAS = [
  { value: "alta", label: "🔴 Urgente", color: "#ef4444" },
  { value: "media", label: "🟡 Media", color: "#f59e0b" },
  { value: "baja", label: "🟢 Baja", color: "#10b981" },
];
const URG = Object.fromEntries(URGENCIAS.map((u) => [u.value, u]));
const PESO = { alta: 0, media: 1, baja: 2 };
const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Comprime una imagen a un data URL (JPEG) pequeño para guardarla en Firestore (< 1 MB por doc).
function comprimirImagen(file, maxLado = 1100, calidad = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxLado || height > maxLado) {
          if (width >= height) { height = Math.round((height * maxLado) / width); width = maxLado; }
          else { width = Math.round((width * maxLado) / height); height = maxLado; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", calidad));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function fechaTicket(t) {
  try { if (t.creadoEn?.toDate) return t.creadoEn.toDate().toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }); } catch {}
  return "";
}

export default function TicketsPanel() {
  const { tickets, ordenes } = useData();
  const { user } = useAuth();

  const [para, setPara] = useState(DESTINATARIOS_TICKET[0]);
  const [crol, setCrol] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [urgencia, setUrgencia] = useState("media");
  const [imagen, setImagen] = useState("");
  const [cargandoImg, setCargandoImg] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const fileRef = useRef(null);

  const [verOC, setVerOC] = useState(null);
  const [verImg, setVerImg] = useState(null);
  const [respId, setRespId] = useState(null);
  const [respTexto, setRespTexto] = useState("");

  // CROLs de la BD para el selector.
  const ordenPorCrol = useMemo(() => {
    const m = {};
    for (const o of ordenes) { const c = (o.crol || "").toString().trim(); if (c && !m[c]) m[c] = o; }
    return m;
  }, [ordenes]);
  const croles = useMemo(() => Object.keys(ordenPorCrol).sort((a, b) => a.localeCompare(b, "es", { numeric: true })), [ordenPorCrol]);
  const clientePorCrol = useMemo(() => Object.fromEntries(croles.map((c) => [c, ordenPorCrol[c]?.cliente || ""])), [croles, ordenPorCrol]);

  const soyAtiende = atiendeTickets(user?.nombre);
  // Tickets que me tocan: los que yo levanté o los dirigidos a mí.
  const misTickets = useMemo(() => {
    const yo = norm(user?.nombre);
    // El equipo de soporte (Ana, Karla, Mario) ve TODOS los tickets; los demás solo los suyos.
    const base = soyAtiende ? [...tickets] : tickets.filter((t) => norm(t.autor) === yo);
    return base
      .sort((a, b) => {
        const ra = a.estado === "resuelto", rb = b.estado === "resuelto";
        if (ra !== rb) return ra ? 1 : -1;
        const pa = PESO[a.urgencia] ?? 1, pb = PESO[b.urgencia] ?? 1;
        if (pa !== pb) return pa - pb;
        return 0;
      });
  }, [tickets, user, soyAtiende]);

  const elegirImagen = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { alert("Selecciona un archivo de imagen."); return; }
    setCargandoImg(true);
    try { setImagen(await comprimirImagen(file)); }
    catch (err) { console.error(err); alert("No se pudo procesar la imagen."); }
    finally { setCargandoImg(false); }
  };

  const levantar = async () => {
    const m = mensaje.trim();
    if (!para || !m) { alert("Elige a quién va dirigido y escribe tu pregunta."); return; }
    setGuardando(true);
    try {
      await crearTicket({ para, crol, mensaje: m, urgencia, imagen, autor: user?.nombre || "" });
      setCrol(""); setMensaje(""); setUrgencia("media"); setImagen("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (e) { console.error(e); alert("No se pudo levantar el ticket (revisa las reglas de Firestore)."); }
    finally { setGuardando(false); }
  };

  const responder = async (t) => {
    try { await actualizarTicket(t.id, { respuesta: respTexto.trim(), estado: "resuelto", respondidoPor: user?.nombre || "" }); setRespId(null); setRespTexto(""); }
    catch (e) { console.error(e); alert("No se pudo guardar la respuesta."); }
  };
  const reabrir = (t) => actualizarTicket(t.id, { estado: "abierto" });
  const borrar = (t) => { if (confirm("¿Eliminar este ticket?")) eliminarTicket(t.id); };

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="section-title" style={{ margin: "0 0 4px", display: "flex", alignItems: "center", gap: 8 }}>
        <Icon name="help" size={17} /> Preguntar sobre una CROL
      </div>
      <p className="td-mut" style={{ margin: "0 0 14px", fontSize: 13, lineHeight: 1.6 }}>
        ¿Dudas sobre una orden? Levanta un <b>ticket</b> a <b>Ana</b>, <b>Mario</b> o <b>Karla</b>: elige la CROL
        (o escríbela), describe tu pregunta, marca la urgencia y, si ayuda, adjunta una imagen.
      </p>

      {/* Formulario */}
      <div className="form-grid">
        <div className="field">
          <label>Dirigido a</label>
          <GlassDropdown value={para} onChange={setPara} options={DESTINATARIOS_TICKET.map((d) => ({ value: d, label: d }))} />
        </div>
        <div className="field">
          <label>CROL <span className="td-mut" style={{ fontWeight: 400 }}>· elige o escribe</span></label>
          <CrolSelect value={crol} onChange={setCrol} croles={croles} clientePorCrol={clientePorCrol} />
        </div>
      </div>
      <div className="field" style={{ marginTop: 10 }}>
        <label>Tu pregunta</label>
        <textarea rows={3} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Describe tu duda sobre la CROL…" />
      </div>
      <div className="form-grid" style={{ marginTop: 10 }}>
        <div className="field">
          <label>Urgencia</label>
          <GlassDropdown value={urgencia} onChange={setUrgencia} options={URGENCIAS} />
        </div>
        <div className="field">
          <label>Imagen <span className="td-mut" style={{ fontWeight: 400 }}>· opcional</span></label>
          {imagen ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src={imagen} alt="adjunto" style={{ width: 46, height: 46, objectFit: "cover", borderRadius: 8, border: "1px solid var(--glass-border)", cursor: "pointer" }} onClick={() => setVerImg(imagen)} />
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setImagen(""); if (fileRef.current) fileRef.current.value = ""; }}>Quitar</button>
            </div>
          ) : (
            <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()} disabled={cargandoImg}>
              <Icon name="file" size={15} /> {cargandoImg ? "Procesando…" : "Adjuntar imagen"}
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={elegirImagen} />
        </div>
      </div>
      <div className="form-actions" style={{ justifyContent: "flex-end", marginTop: 14 }}>
        <button className="btn btn-primary" onClick={levantar} disabled={!mensaje.trim() || guardando}>
          <Icon name="plus" size={15} /> {guardando ? "Enviando…" : "Levantar ticket"}
        </button>
      </div>

      {/* Lista de tickets */}
      {misTickets.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div className="k" style={{ fontSize: 11.5, textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 10 }}>
            {soyAtiende ? "Todos los tickets" : "Tus tickets"} ({misTickets.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {misTickets.map((t) => {
              const u = URG[t.urgencia] || URG.media;
              const resuelto = t.estado === "resuelto";
              // Cualquiera del equipo de soporte (Ana, Karla, Mario) puede responder cualquier ticket.
              const puedoResponder = atiendeTickets(user?.nombre);
              const puedoBorrar = norm(t.autor) === norm(user?.nombre) || puedoResponder;
              const oc = ordenPorCrol[(t.crol || "").trim()];
              return (
                <div key={t.id} className="card" style={{ padding: "12px 14px", borderLeft: `4px solid ${u.color}`, opacity: resuelto ? 0.7 : 1 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                        <span className="chip" style={{ background: u.color, color: "#fff", fontSize: 10.5 }}>{u.label}</span>
                        <span className="chip soft" style={{ fontSize: 10.5 }}>Para: {t.para}</span>
                        {t.crol && (oc
                          ? <button type="button" className="chip soft" style={{ fontSize: 10.5, cursor: "pointer", border: "none" }} onClick={() => setVerOC(oc)}><Icon name="file" size={11} /> CROL {t.crol}</button>
                          : <span className="chip soft" style={{ fontSize: 10.5 }}><Icon name="file" size={11} /> CROL {t.crol}</span>)}
                        {resuelto && <span className="chip" style={{ background: "#10b981", color: "#fff", fontSize: 10.5 }}>Resuelto</span>}
                      </div>
                      <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{t.mensaje}</div>
                      {t.imagen && (
                        <img src={t.imagen} alt="adjunto" style={{ marginTop: 8, maxWidth: 120, maxHeight: 120, borderRadius: 8, border: "1px solid var(--glass-border)", cursor: "pointer", display: "block" }} onClick={() => setVerImg(t.imagen)} />
                      )}
                      <div className="td-mut" style={{ fontSize: 11.5, marginTop: 6, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Icon name="user" size={11} /> {t.autor || "—"}{fechaTicket(t) ? ` · ${fechaTicket(t)}` : ""}
                      </div>
                      {t.respuesta && (
                        <div style={{ marginTop: 8, background: "rgba(16,185,129,0.08)", borderRadius: 8, padding: "8px 10px", fontSize: 13 }}>
                          <b style={{ color: "#10b981" }}>Respuesta{t.respondidoPor ? ` · ${t.respondidoPor}` : ""}:</b>
                          <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", marginTop: 2 }}>{t.respuesta}</div>
                        </div>
                      )}
                      {respId === t.id && (
                        <div style={{ marginTop: 10 }}>
                          <textarea rows={2} value={respTexto} onChange={(e) => setRespTexto(e.target.value)} placeholder="Escribe tu respuesta…" autoFocus />
                          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
                            <button className="btn btn-outline btn-sm" onClick={() => { setRespId(null); setRespTexto(""); }}>Cancelar</button>
                            <button className="btn btn-primary btn-sm" onClick={() => responder(t)}><Icon name="check" size={14} /> Responder y cerrar</button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                      {puedoResponder && !resuelto && respId !== t.id && (
                        <button type="button" className="icon-btn sm" title="Responder" onClick={() => { setRespId(t.id); setRespTexto(t.respuesta || ""); }}><Icon name="edit" size={13} /></button>
                      )}
                      {puedoResponder && resuelto && (
                        <button type="button" className="icon-btn sm" title="Reabrir" onClick={() => reabrir(t)}><Icon name="circle" size={13} /></button>
                      )}
                      {puedoBorrar && (
                        <button type="button" className="icon-btn-del sm" title="Eliminar" onClick={() => borrar(t)}><Icon name="trash" size={13} /></button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {verOC && <DetalleOC oc={verOC} onClose={() => setVerOC(null)} />}
      {verImg && (
        <Modal title="Imagen del ticket" onClose={() => setVerImg(null)} maxWidth={720}>
          <img src={verImg} alt="adjunto" style={{ width: "100%", borderRadius: 10 }} />
        </Modal>
      )}
    </div>
  );
}
