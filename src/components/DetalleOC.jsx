import { useState } from "react";
import Modal from "./Modal";
import OCForm from "./OCForm";
import FlowStepper from "./FlowStepper";
import { EstadoChip, EtapaChip } from "./Chip";
import Semaforo from "./Semaforo";
import Progreso from "./Progreso";
import GlassDropdown from "./GlassDropdown";
import Icon from "./Icon";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { puedeVerPendientes, notasVisibles } from "../constants/usuarios";
import { ESTADOS_ENVIO } from "../constants/catalogs";
import { fmtFecha, fmtNum, partidasDe, facturasDe, clientesDe, cantidadTotal } from "../utils/format";
import { estaAtrasada } from "../utils/estimacion";
import {
  actualizarOrden,
  crearOrden,
  cambiarEstado,
  cerrarOrden,
  reabrirOrden,
  eliminarOrden,
  crearNota,
} from "../services/ocService";

const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const URGENCIAS = [
  { value: "alta", label: "🔴 Urgente" },
  { value: "media", label: "🟡 Media" },
  { value: "baja", label: "🟢 Baja" },
];

function Item({ k, v, alerta }) {
  return (
    <div className="detail-item">
      <div className="k">{k}</div>
      <div className="v" style={alerta ? { color: "#ef4444", fontWeight: 700 } : undefined}>
        {v || "—"}
      </div>
    </div>
  );
}

function PdfLink({ k, url }) {
  return (
    <div className="detail-item">
      <div className="k">{k}</div>
      <div className="v">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="pdf-link">
            <Icon name="file" size={16} /> Ver PDF
          </a>
        ) : (
          "—"
        )}
      </div>
    </div>
  );
}

export default function DetalleOC({ oc, onClose }) {
  const { esAdmin, esSuper, user } = useAuth();
  const { notas } = useData();
  const [editar, setEditar] = useState(false);
  const [duplicar, setDuplicar] = useState(false);

  // Karla y Ana (y Sistemas) pueden duplicar órdenes para no re-capturarlas.
  const puedeDuplicar = esSuper || ["karla arriaga", "ana garcia"].includes(norm(user?.nombre));

  // Pendientes vinculados a esta CROL.
  const puedeNota = puedeVerPendientes(user?.nombre);
  const crol = (oc.crol || "").trim();
  const pendientesCrol = !crol ? [] : notasVisibles(notas, user?.nombre).filter((n) => (n.referencia || "").trim() === crol);
  const tieneNota = pendientesCrol.some((n) => !n.hecho); // ilumina solo si hay pendiente activo
  const URG = { alta: { label: "🔴 Urgente", color: "#ef4444" }, media: { label: "🟡 Media", color: "#f59e0b" }, baja: { label: "🟢 Baja", color: "#10b981" } };
  const fechaNota = (n) => { try { if (n.creadoEn?.toDate) return n.creadoEn.toDate().toLocaleDateString("es-MX", { day: "2-digit", month: "short" }); } catch {} return ""; };
  const [agregarNota, setAgregarNota] = useState(false);
  const [nTexto, setNTexto] = useState("");
  const [nUrg, setNUrg] = useState("media");
  const [nGuardando, setNGuardando] = useState(false);
  const guardarNota = async () => {
    const t = nTexto.trim();
    if (!t) return;
    setNGuardando(true);
    try {
      await crearNota({ texto: t, urgencia: nUrg, referencia: crol, autor: user?.nombre || "" });
      setAgregarNota(false); setNTexto(""); setNUrg("media");
    } catch (e) { console.error(e); alert("No se pudo guardar el pendiente (revisa las reglas de Firestore)."); }
    finally { setNGuardando(false); }
  };

  // Copia de la orden sin los campos del sistema (para nacer como orden nueva).
  const duplicado = (() => {
    const { id, cerrada, creadoEn, actualizadoEn, fechaCierre, etapa, ...resto } = oc;
    return resto;
  })();

  const onGuardar = async (data) => {
    await actualizarOrden(oc.id, data);
    setEditar(false);
  };

  const onDuplicar = async (data) => {
    await crearOrden(data);
    setDuplicar(false);
    onClose();
  };

  const avanzar = async (v) => {
    await cambiarEstado(oc.id, v);
  };

  const cerrar = async () => {
    if (confirm("¿Cerrar esta OC? Se moverá al histórico de Cerradas.")) {
      await cerrarOrden(oc.id);
      onClose();
    }
  };
  const reabrir = async () => {
    await reabrirOrden(oc.id);
    onClose();
  };
  const borrar = async () => {
    if (confirm("¿Eliminar definitivamente esta OC?")) {
      await eliminarOrden(oc.id);
      onClose();
    }
  };

  return (
    <Modal
      title={editar ? "Editar OC" : duplicar ? "Duplicar OC" : `OC ${oc.crol || oc.ocCliente || ""}`}
      onClose={onClose}
    >
      {editar ? (
        <OCForm
          inicial={oc}
          modo="editar"
          onSubmit={onGuardar}
          onCancel={() => setEditar(false)}
        />
      ) : duplicar ? (
        <>
          <div className="ayuda-tip" style={{ marginBottom: 14 }}>
            <Icon name="copy" size={16} />
            <span>Estás <b>duplicando</b> esta orden. Revisa y ajusta los datos; al guardar se creará una <b>orden nueva</b>.</span>
          </div>
          <OCForm
            inicial={duplicado}
            modo="crear"
            onSubmit={onDuplicar}
            onCancel={() => setDuplicar(false)}
          />
        </>
      ) : (
        <>
          <FlowStepper etapa={oc.etapa} cerrada={oc.cerrada} />
          <div style={{ margin: "14px 0 4px" }}><Progreso etapa={oc.etapa} cerrada={oc.cerrada} showLabel /></div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "12px 0 18px", flexWrap: "wrap" }}>
            <EtapaChip etapa={oc.etapa} cerrada={oc.cerrada} />
            <EstadoChip estado={oc.estadoEnvio} />
            <Semaforo oc={oc} showLabel />
            {oc.noAplica && <span className="chip" style={{ background: "#64748b" }}>No aplica · {oc.noAplica}{oc.noAplica === "Otro" && oc.noAplicaDetalle ? `: ${oc.noAplicaDetalle}` : ""}</span>}
            {esAdmin && !oc.cerrada && (
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                <span className="td-mut">Cambiar estado:</span>
                <div style={{ width: 180 }}>
                  <GlassDropdown value={oc.estadoEnvio} onChange={avanzar} options={ESTADOS_ENVIO} />
                </div>
              </div>
            )}
            {!esAdmin && (
              <span className="chip soft" style={{ marginLeft: "auto" }}><Icon name="eye" size={14} /> Solo lectura</span>
            )}
          </div>

          <div className="card" style={{ marginBottom: 18 }}>
            <div className="detail-grid">
              {clientesDe(oc).length > 1 ? (
                <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
                  <div className="k">Clientes y OC</div>
                  <div className="v">
                    {clientesDe(oc).map((c, i) => (
                      <div key={i}>{c.cliente || "—"}{c.ocCliente ? ` · OC: ${c.ocCliente}` : ""}</div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <Item k="Cliente" v={oc.cliente} />
                  <Item k="OC Cliente" v={oc.ocCliente} />
                </>
              )}
              <Item k="CROL" v={oc.crol} />
              <PdfLink k="Vínculo CROL" url={oc.crolUrl} />
              <Item k="Proveedor" v={oc.proveedor} />
              <Item k="Estado Envío" v={oc.estadoEnvio} />
              <Item k="Cantidad total" v={fmtNum(cantidadTotal(oc))} />
              <Item k="Recepción OC" v={fmtFecha(oc.fechaRecepcionOC)} />
              <Item k="Envío a compras" v={fmtFecha(oc.fechaEnvioCompras)} />
              <Item k="T. entrega cliente" v={oc.tiempoEntregaCliente} />
              <Item k="Estimada cliente" v={fmtFecha(oc.fechaEstimadaCliente)} />
              <Item k="Fecha del proceso" v={fmtFecha(oc.fechaProceso)} />
              <Item k="T. entrega Bloobit" v={oc.tiempoEntregaBloobit} />
              <Item k="Estimada Bloobit" v={fmtFecha(oc.fechaEstimadaBloobit)} alerta={estaAtrasada(oc)} />
              <Item k="Entrega real cliente" v={fmtFecha(oc.fechaEntregaRealCliente)} />
              <Item k="Indicador" v={oc.noAplica ? `No aplica · ${oc.noAplica}${oc.noAplica === "Otro" && oc.noAplicaDetalle ? `: ${oc.noAplicaDetalle}` : ""}` : "Sí aplica"} />
            </div>

            {/* Partidas */}
            <div style={{ marginTop: 16 }}>
              <div className="k" style={{ fontSize: 11.5, textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>Partidas</div>
              <div className="mini-table">
                <div className="mini-row mini-head">
                  <span style={{ width: 50 }}>#</span>
                  <span style={{ width: 130 }}>Clave</span>
                  <span style={{ flex: 1 }}>Descripción</span>
                  <span style={{ width: 60, textAlign: "right" }}>Cant.</span>
                </div>
                {partidasDe(oc).map((pt, i) => (
                  <div className="mini-row" key={i}>
                    <span style={{ width: 50 }}>{pt.partida}</span>
                    <span style={{ width: 130 }}>{pt.claveProducto || "—"}</span>
                    <span style={{ flex: 1 }}>{pt.descripcion || "—"}</span>
                    <span style={{ width: 60, textAlign: "right" }}>{fmtNum(pt.cantidad)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Facturas */}
            <div style={{ marginTop: 16 }}>
              <div className="k" style={{ fontSize: 11.5, textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>Facturas</div>
              {facturasDe(oc).length ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {facturasDe(oc).map((fc, i) => (
                    <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <span style={{ fontWeight: 600 }}>{fc.numero || "(sin número)"}</span>
                      {fc.url ? (
                        <a href={fc.url} target="_blank" rel="noopener noreferrer" className="pdf-link"><Icon name="file" size={15} /> Ver PDF</a>
                      ) : (
                        <span className="td-mut">sin enlace</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="td-mut">—</div>
              )}
            </div>

            {oc.comentario && (
              <div style={{ marginTop: 16 }}>
                <div className="k" style={{ fontSize: 11.5, textTransform: "uppercase", color: "var(--muted)", fontWeight: 600 }}>Comentario</div>
                <div style={{ marginTop: 4 }}>{oc.comentario}</div>
              </div>
            )}

            {puedeNota && pendientesCrol.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div className="k" style={{ fontSize: 11.5, textTransform: "uppercase", color: "var(--muted)", fontWeight: 600, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon name="notebook" size={14} style={{ color: "#f59e0b" }} /> Pendientes de esta CROL ({pendientesCrol.length})
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {pendientesCrol.map((n) => {
                    const u = URG[n.urgencia] || URG.media;
                    return (
                      <div key={n.id} style={{ borderLeft: `3px solid ${u.color}`, background: "rgba(245,158,11,0.06)", borderRadius: 8, padding: "8px 12px" }}>
                        <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", opacity: n.hecho ? 0.55 : 1, textDecoration: n.hecho ? "line-through" : "none" }}>{n.texto}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 5, flexWrap: "wrap" }}>
                          <span className="chip" style={{ background: u.color, color: "#fff", fontSize: 10.5 }}>{u.label}</span>
                          {n.hecho && <span className="chip soft" style={{ fontSize: 10.5 }}>Hecho</span>}
                          <span className="td-mut" style={{ fontSize: 11.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Icon name="user" size={11} /> {n.autor || "—"}{fechaNota(n) ? ` · ${fechaNota(n)}` : ""}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {esAdmin && (
            <div className="form-actions" style={{ justifyContent: "space-between" }}>
              <button className="btn btn-danger" onClick={borrar}><Icon name="trash" size={16} /> Eliminar</button>
              <div style={{ display: "flex", gap: 10 }}>
                {puedeNota && crol && (
                  <button
                    className="btn btn-outline"
                    onClick={() => setAgregarNota(true)}
                    title={tieneNota ? "Esta CROL ya tiene pendiente(s) — agregar otro" : "Agregar pendiente a esta CROL"}
                    style={tieneNota ? { color: "#f59e0b", borderColor: "#f59e0b" } : undefined}
                  >
                    <Icon name="notebook" size={16} />
                  </button>
                )}
                {puedeDuplicar && (
                  <button className="btn btn-outline" onClick={() => setDuplicar(true)} title="Duplicar orden"><Icon name="copy" size={16} /></button>
                )}
                <button className="btn btn-outline" onClick={() => setEditar(true)}><Icon name="edit" size={16} /> Editar</button>
                {oc.cerrada ? (
                  <button className="btn btn-ghost" onClick={reabrir}>Reabrir</button>
                ) : (
                  <button className="btn btn-green" onClick={cerrar}><Icon name="check" size={16} /> Cerrar OC</button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {agregarNota && (
        <Modal title="Agregar pendiente a la CROL" onClose={() => setAgregarNota(false)} maxWidth={480}>
          <div className="field">
            <label>CROL</label>
            <div className="chip soft" style={{ fontSize: 13 }}>
              <Icon name="file" size={13} /> {crol}{oc.cliente ? ` · ${oc.cliente}` : ""}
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
            <button className="btn btn-outline" onClick={() => setAgregarNota(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={guardarNota} disabled={!nTexto.trim() || nGuardando}>
              <Icon name="plus" size={15} /> {nGuardando ? "Guardando…" : "Agregar pendiente"}
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}
