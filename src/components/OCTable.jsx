import { useState, useMemo } from "react";
import DetalleOC from "./DetalleOC";
import { EstadoChip, EtapaChip } from "./Chip";
import Semaforo from "./Semaforo";
import Icon from "./Icon";
import Modal from "./Modal";
import GlassDropdown from "./GlassDropdown";
import { fmtFecha, fmtNum, partidasDe, facturasDe, clientesDe, cantidadTotal } from "../utils/format";
import { evalEntrega, colorSemaforo } from "../utils/estimacion";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { puedeVerPendientes } from "../constants/usuarios";
import { crearNota } from "../services/ocService";

const URGENCIAS = [
  { value: "alta", label: "🔴 Urgente" },
  { value: "media", label: "🟡 Media" },
  { value: "baja", label: "🟢 Baja" },
];

const IND = {
  aTiempo: { txt: "A tiempo", color: "#10b981", bg: "#ecfdf5" },
  atrasada: { txt: "Atrasada", color: "#ef4444", bg: "#fef2f2" },
  noAplica: { txt: "No aplica", color: "#64748b", bg: "#f1f5f9" },
};
function IndicadorChip({ oc }) {
  const r = evalEntrega(oc);
  if (!r) return <span className="td-mut">—</span>;
  const c = IND[r];
  return <span className="chip" style={{ background: c.bg, color: c.color }}>{c.txt}</span>;
}

export default function OCTable({
  titulo,
  rows,
  vacio = "No hay órdenes en esta vista.",
  mostrarEtapa = true,
  mostrarHoja = false,
  mostrarIndicador = false,
}) {
  const [sel, setSel] = useState(null);
  const cols = 9 + (mostrarEtapa ? 1 : 0) + (mostrarIndicador ? 1 : 0) + (mostrarHoja ? 1 : 0);

  const { notas } = useData();
  const { user } = useAuth();
  const puedeNota = puedeVerPendientes(user?.nombre);

  // CROLs que ya tienen al menos un pendiente/comentario (para pintar el icono de amarillo).
  const crolesConNota = useMemo(() => {
    const s = new Set();
    for (const n of notas || []) { const r = (n.referencia || "").trim(); if (r) s.add(r); }
    return s;
  }, [notas]);

  // Modal para agregar un pendiente desde la CROL.
  const [notaOC, setNotaOC] = useState(null);
  const [nTexto, setNTexto] = useState("");
  const [nUrg, setNUrg] = useState("media");
  const [nGuardando, setNGuardando] = useState(false);

  const abrirNota = (o) => { setNotaOC(o); setNTexto(""); setNUrg("media"); };
  const guardarNota = async () => {
    const t = nTexto.trim();
    if (!t || !notaOC) return;
    setNGuardando(true);
    try {
      await crearNota({ texto: t, urgencia: nUrg, referencia: (notaOC.crol || "").trim(), autor: user?.nombre || "" });
      setNotaOC(null);
    } catch (e) { console.error(e); alert("No se pudo guardar el pendiente (revisa las reglas de Firestore)."); }
    finally { setNGuardando(false); }
  };

  return (
    <div className="table-wrap">
      {titulo && (
        <div className="table-head">
          <h3>{titulo}</h3>
          <span className="count">· {rows.length} órdenes</span>
        </div>
      )}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th></th>
              <th>Cliente</th>
              <th>OC / CROL</th>
              <th>Descripción</th>
              <th>Cant.</th>
              <th>Proveedor</th>
              <th>Estado</th>
              {mostrarEtapa && <th>Etapa</th>}
              <th>Estim. Bloobit</th>
              <th>Factura</th>
              {mostrarIndicador && <th>Indicador</th>}
              {mostrarHoja && <th>Hoja</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={cols}>
                  <div className="empty">
                    <Icon name="inbox" size={40} strokeWidth={1.4} style={{ opacity: .5, marginBottom: 8 }} />
                    <div>{vacio}</div>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((o) => {
                const parts = partidasDe(o);
                const primera = parts[0] || {};
                const desc = primera.descripcion || "";
                const facs = facturasDe(o);
                return (
                <tr key={o.id} onClick={() => setSel(o)} style={{ cursor: "pointer" }} className={colorSemaforo(o) === "rojo" ? "fila-atrasada" : ""}>
                  <td><Semaforo oc={o} /></td>
                  <td className="td-strong">
                    {o.cliente || "—"}
                    {clientesDe(o).length > 1 && <span className="chip soft" style={{ fontSize: 10, marginLeft: 6 }}>+{clientesDe(o).length - 1}</span>}
                    {o.noAplica && <div className="chip soft" style={{ fontSize: 10, marginTop: 3 }}>No aplica · {o.noAplica}</div>}
                  </td>
                  <td>
                    <div className="td-strong">{o.ocCliente || "—"}</div>
                    <div className="td-mut" style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                      {o.crol}
                      {puedeNota && (o.crol || "").trim() && (
                        <button
                          type="button"
                          className="crol-nota-btn"
                          onClick={(e) => { e.stopPropagation(); abrirNota(o); }}
                          title={crolesConNota.has((o.crol || "").trim()) ? "Esta CROL ya tiene pendiente(s) — agregar otro" : "Agregar pendiente a esta CROL"}
                          style={crolesConNota.has((o.crol || "").trim()) ? { color: "#f59e0b" } : undefined}
                        >
                          <Icon name="notebook" size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="td-desc">
                    {desc ? (desc.length > 85 ? desc.slice(0, 85) + "…" : desc) : "—"}
                    <div className="td-mut" style={{ fontSize: 12 }}>
                      {primera.claveProducto}
                      {parts.length > 1 && <span> · +{parts.length - 1} partida{parts.length - 1 > 1 ? "s" : ""}</span>}
                    </div>
                  </td>
                  <td>{fmtNum(cantidadTotal(o))}</td>
                  <td>{o.proveedor || "—"}</td>
                  <td><EstadoChip estado={o.estadoEnvio} /></td>
                  {mostrarEtapa && (
                    <td><EtapaChip etapa={o.etapa} cerrada={o.cerrada} /></td>
                  )}
                  <td className="td-mut">{fmtFecha(o.fechaEstimadaBloobit)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    {facs.length ? (
                      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                        {facs.map((fc, i) =>
                          fc.url ? (
                            <a key={i} href={fc.url} target="_blank" rel="noopener noreferrer" className="pdf-link" title={fc.numero || "Ver factura"}><Icon name="file" size={16} /></a>
                          ) : (
                            <span key={i} className="td-mut" title={fc.numero} style={{ fontSize: 12 }}>{fc.numero || "—"}</span>
                          )
                        )}
                      </div>
                    ) : (
                      <span className="td-mut">—</span>
                    )}
                  </td>
                  {mostrarIndicador && (
                    <td><IndicadorChip oc={o} /></td>
                  )}
                  {mostrarHoja && (
                    <td><span className="chip soft">{o.cerrada ? "Cerradas" : "Pendientes"}</span></td>
                  )}
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {sel && <DetalleOC oc={sel} onClose={() => setSel(null)} />}

      {notaOC && (
        <Modal title="Agregar pendiente a la CROL" onClose={() => setNotaOC(null)} maxWidth={480}>
          <div className="field">
            <label>CROL</label>
            <div className="chip soft" style={{ fontSize: 13 }}>
              <Icon name="file" size={13} /> {notaOC.crol}{notaOC.cliente ? ` · ${notaOC.cliente}` : ""}
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Comentario</label>
            <textarea rows={3} value={nTexto} onChange={(e) => setNTexto(e.target.value)} placeholder="Escribe el pendiente o comentario…" autoFocus />
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Urgencia</label>
            <GlassDropdown value={nUrg} onChange={setNUrg} options={URGENCIAS} />
          </div>
          <div className="form-actions" style={{ justifyContent: "flex-end", marginTop: 16 }}>
            <button className="btn btn-outline" onClick={() => setNotaOC(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={guardarNota} disabled={!nTexto.trim() || nGuardando}>
              <Icon name="plus" size={15} /> {nGuardando ? "Guardando…" : "Agregar pendiente"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
