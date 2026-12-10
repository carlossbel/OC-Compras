import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "./Modal";
import Icon from "./Icon";

// Sube esta versión cuando quieras que el aviso vuelva a aparecer para todos.
const VERSION = "2026-12-10";
const KEY = "oc_novedades_vista";
const SEGUNDOS = 5;

const NOVEDADES = [
  {
    icon: "notebook",
    color: "#f59e0b",
    titulo: "Pendientes",
    texto: "Lleva una libreta de pendientes por CROL con urgencia. Al terminar uno, la CROL deja de iluminarse y pasa a Completados. Cada quien ve los suyos (Ana, Karla, Carlos y Mario los comparten).",
  },
  {
    icon: "help",
    color: "#6366f1",
    titulo: "Soporte",
    texto: "Levanta tickets a Ana, Mario o Karla sobre una CROL: eliges o escribes la orden, pones la urgencia y hasta adjuntas una imagen. Está al final de Ayuda.",
  },
  {
    icon: "search",
    color: "#10b981",
    titulo: "Cliente buscable en Nueva OC",
    texto: "En Nueva OC escribe el cliente y aparecen las coincidencias; si no existe, lo agregas al vuelo.",
  },
  {
    icon: "copy",
    color: "#0ea5e9",
    titulo: "Duplicar e indicadores",
    texto: "Duplica órdenes para no recapturar, y revisa el indicador de ingreso de OC a tiempo en el Dashboard y Reportes.",
  },
];

export default function NovedadesModal() {
  const nav = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [resto, setResto] = useState(SEGUNDOS);
  const timers = useRef([]);

  const cerrar = () => {
    setAbierto(false);
    timers.current.forEach((t) => clearInterval(t));
    timers.current.forEach((t) => clearTimeout(t));
    try { localStorage.setItem(KEY, VERSION); } catch {}
  };

  useEffect(() => {
    let vista = "";
    try { vista = localStorage.getItem(KEY) || ""; } catch {}
    if (vista === VERSION) return;
    setAbierto(true);
    const tick = setInterval(() => setResto((s) => (s > 0 ? s - 1 : 0)), 1000);
    const fin = setTimeout(() => cerrar(), SEGUNDOS * 1000);
    timers.current = [tick, fin];
    return () => { clearInterval(tick); clearTimeout(fin); };
  }, []);

  const irA = (ruta) => { cerrar(); nav(ruta); };

  if (!abierto) return null;

  return (
    <Modal title="✨ Novedades" onClose={cerrar} maxWidth={560}>
      <p className="td-mut" style={{ margin: "0 0 14px", lineHeight: 1.6 }}>
        Esto es lo nuevo en el sistema. Toca un botón para ir directo a la sección.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {NOVEDADES.map((n) => (
          <div key={n.titulo} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 9, display: "grid", placeItems: "center", background: `color-mix(in srgb, ${n.color} 16%, transparent)`, color: n.color }}>
              <Icon name={n.icon} size={17} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{n.titulo}</div>
              <div className="td-mut" style={{ fontSize: 12.5, lineHeight: 1.55 }}>{n.texto}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="form-actions" style={{ justifyContent: "space-between", alignItems: "center", marginTop: 18, flexWrap: "wrap", gap: 10 }}>
        <span className="td-mut" style={{ fontSize: 12 }}>Se cierra solo en {resto}s</span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-outline" onClick={() => irA("/ayuda#soporte")}>
            <Icon name="help" size={15} /> Ir a Soporte
          </button>
          <button className="btn btn-primary" onClick={() => irA("/pendientes-notas")}>
            <Icon name="notebook" size={15} /> Ver Pendientes
          </button>
        </div>
      </div>
    </Modal>
  );
}
