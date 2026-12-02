import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";

// Selector buscable de CROL (con efecto vidrio) que lista las CROL existentes en la BD.
// Permite también texto libre (p. ej. un enlace). clientePorCrol: { crol: "Cliente" }.
// El menú se renderiza en un portal (position: fixed) para que las tarjetas con
// backdrop-filter no lo tapen.
export default function CrolSelect({ value, onChange, croles, clientePorCrol = {}, placeholder = "Escribe o elige una CROL…" }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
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
    const base = !q
      ? croles
      : croles.filter((c) => c.toLowerCase().includes(q) || (clientePorCrol[c] || "").toLowerCase().includes(q));
    return base.slice(0, 60);
  }, [q, croles, clientePorCrol]);

  const abrir = () => { calcPos(); setOpen(true); };
  const elegir = (c) => { onChange(c); setOpen(false); };

  return (
    <div className="crol-sel" ref={wrapRef}>
      <div className="crol-input">
        <Icon name="search" size={15} className="crol-ic" />
        <input
          ref={inpRef}
          value={value}
          onChange={(e) => { onChange(e.target.value); if (!open) abrir(); }}
          onFocus={abrir}
          placeholder={placeholder}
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
          {filtradas.length === 0 ? (
            <div className="crol-empty">Sin CROL que coincida. Puedes escribir un texto o enlace.</div>
          ) : (
            filtradas.map((c) => (
              <button type="button" key={c} className={`crol-opt ${String(c) === String(value) ? "sel" : ""}`} onClick={() => elegir(c)}>
                <span className="crol-opt-crol">{c}</span>
                {clientePorCrol[c] && <span className="crol-opt-cli">{clientePorCrol[c]}</span>}
              </button>
            ))
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
