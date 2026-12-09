import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useData } from "../context/DataContext";
import { crearCliente } from "../services/ocService";
import Icon from "./Icon";

// Campo de cliente buscable: escribes y van apareciendo coincidencias.
// Permite texto libre y guardar un cliente nuevo que no exista.
// vendedor: a quién se le asigna el cliente agregado (según la clave del producto).
export default function ClienteField({ value, onChange, vendedor }) {
  const { clientes } = useData();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const wrapRef = useRef(null);
  const inpRef = useRef(null);
  const menuRef = useRef(null);

  const calcPos = useCallback(() => {
    const r = inpRef.current?.getBoundingClientRect();
    if (!r) return;
    const margen = 12;
    const abajo = window.innerHeight - r.bottom - margen;
    const haciaAbajo = abajo >= 240 || abajo >= r.top;
    setPos({
      left: r.left,
      width: r.width,
      ...(haciaAbajo
        ? { top: r.bottom + 6, maxHeight: Math.max(220, abajo) }
        : { top: Math.max(margen, r.top - 6 - Math.min(300, r.top - margen)), maxHeight: Math.max(220, r.top - margen) }),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (wrapRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onMove = () => calcPos();
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, calcPos]);

  const q = (value || "").toLowerCase().trim();
  const filtradas = useMemo(() => {
    const base = !q ? clientes : clientes.filter((c) => c.toLowerCase().includes(q));
    return base.slice(0, 60);
  }, [q, clientes]);

  // ¿El texto escrito coincide exactamente con un cliente existente?
  const existe = useMemo(() => clientes.some((c) => c.toLowerCase().trim() === q), [clientes, q]);

  const abrir = () => { calcPos(); setOpen(true); };
  const elegir = (c) => { onChange(c); setOpen(false); };

  const agregarNuevo = async () => {
    const n = (value || "").trim();
    if (!n) return;
    setGuardando(true);
    try {
      await crearCliente(n, vendedor);
      onChange(n);
      setOpen(false);
    } catch (err) {
      console.error(err);
      alert("No se pudo guardar el cliente. Revisa las reglas de Firestore (colección clientes).");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="field">
      <label>Cliente <span className="req">*</span></label>
      <div className="crol-sel" ref={wrapRef}>
        <div className="crol-input">
          <Icon name="search" size={15} className="crol-ic" />
          <input
            ref={inpRef}
            value={value || ""}
            onChange={(e) => { onChange(e.target.value); if (!open) abrir(); }}
            onFocus={abrir}
            placeholder="Escribe para buscar el cliente…"
          />
          {value ? (
            <button type="button" className="crol-x" title="Limpiar" onClick={() => { onChange(""); setOpen(false); }}>
              <Icon name="x" size={14} />
            </button>
          ) : (
            <Icon name="chevronDown" size={15} className={open ? "gdrop-chev open" : "gdrop-chev"} />
          )}
        </div>
        {open && pos && createPortal(
          <div
            ref={menuRef}
            className="crol-menu"
            style={{ position: "fixed", left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }}
          >
            {filtradas.map((c) => (
              <button type="button" key={c} className={`crol-opt ${String(c) === String(value) ? "sel" : ""}`} onClick={() => elegir(c)}>
                <span className="crol-opt-crol">{c}</span>
              </button>
            ))}
            {q && !existe && (
              <button type="button" className="crol-opt crol-opt-add" onClick={agregarNuevo} disabled={guardando}>
                <Icon name="plus" size={14} />
                <span>{guardando ? "Guardando…" : `Agregar “${value.trim()}” como nuevo cliente`}</span>
              </button>
            )}
            {filtradas.length === 0 && !q && (
              <div className="crol-empty">Escribe el nombre del cliente…</div>
            )}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}
