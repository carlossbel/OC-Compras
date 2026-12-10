import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import Icon from "./Icon";

// Sube esta versión cuando quieras que el aviso vuelva a aparecer para todos.
const VERSION = "2026-12-10.2";
const KEY = "oc_novedades_conteo"; // guarda "VERSION:vecesMostradas"
const SEGUNDOS = 7;
const MAX_VECES = 3;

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
    texto: "Levanta tickets a Ana, Mario o Karla sobre una CROL: eliges o escribes la orden, pones la urgencia y hasta adjuntas una imagen. Ya está en el menú lateral.",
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
  const [vista, setVista] = useState("banner"); // "banner" | "detalle"
  const [resto, setResto] = useState(SEGUNDOS);
  const timers = useRef([]);

  const limpiarTimers = () => {
    timers.current.forEach((t) => { clearInterval(t); clearTimeout(t); });
    timers.current = [];
  };

  const cerrar = () => {
    setAbierto(false);
    limpiarTimers();
  };

  const abrirNovedades = () => { limpiarTimers(); setVista("detalle"); };

  useEffect(() => {
    // Lee cuántas veces se ha mostrado esta versión.
    let veces = 0;
    try {
      const guardado = localStorage.getItem(KEY) || "";
      const [ver, n] = guardado.split(":");
      if (ver === VERSION) veces = parseInt(n, 10) || 0;
    } catch {}
    if (veces >= MAX_VECES) return;

    // Cuenta esta aparición.
    try { localStorage.setItem(KEY, `${VERSION}:${veces + 1}`); } catch {}

    setAbierto(true);
    const tick = setInterval(() => setResto((s) => (s > 0 ? s - 1 : 0)), 1000);
    const fin = setTimeout(() => cerrar(), SEGUNDOS * 1000);
    timers.current = [tick, fin];
    return () => limpiarTimers();
  }, []);

  const irA = (ruta) => { cerrar(); nav(ruta); };

  if (!abierto) return null;

  return createPortal(
    <div className="modal-back" onClick={cerrar}>
      <div className="modal nov-modal" style={{ maxWidth: vista === "banner" ? 460 : 560 }} onClick={(e) => e.stopPropagation()}>
        <button className="nov-x" onClick={cerrar} aria-label="Cerrar"><Icon name="x" size={18} /></button>

        {vista === "banner" ? (
          <div className="nov-banner">
            <div className="nov-hero">
              <div className="nov-sparkle">✨</div>
              <div className="nov-hero-deco" />
            </div>
            <div className="nov-banner-body">
              <div className="nov-tag">Novedades</div>
              <h2 style={{ margin: "6px 0 6px" }}>¡Hay cosas nuevas!</h2>
              <p className="td-mut" style={{ margin: "0 0 16px", lineHeight: 1.55 }}>
                Actualizamos el sistema con Pendientes, Soporte y más. Échale un ojo.
              </p>
              <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={abrirNovedades}>
                <Icon name="chevronDown" size={16} /> Abrir novedades
              </button>
              <div className="td-mut" style={{ fontSize: 12, marginTop: 10, textAlign: "center" }}>Se cierra solo en {resto}s</div>
            </div>
          </div>
        ) : (
          <div className="modal-body" style={{ paddingTop: 22 }}>
            <div className="nov-tag" style={{ marginBottom: 10 }}>✨ Novedades</div>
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
            <div className="form-actions" style={{ justifyContent: "flex-end", marginTop: 18, flexWrap: "wrap", gap: 10 }}>
              <button className="btn btn-outline" onClick={() => irA("/soporte")}><Icon name="help" size={15} /> Ir a Soporte</button>
              <button className="btn btn-primary" onClick={() => irA("/pendientes-notas")}><Icon name="notebook" size={15} /> Ver Pendientes</button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
