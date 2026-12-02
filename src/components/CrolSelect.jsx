import { useState, useRef, useEffect, useMemo } from "react";
import Icon from "./Icon";

// Selector buscable de CROL (con efecto vidrio) que lista las CROL existentes en la BD.
// Permite también texto libre (p. ej. un enlace). clientePorCrol: { crol: "Cliente" }.
export default function CrolSelect({ value, onChange, croles, clientePorCrol = {}, placeholder = "Escribe o elige una CROL…" }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});
  const ref = useRef(null);
  const inpRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const q = (value || "").toLowerCase().trim();
  const filtradas = useMemo(() => {
    const base = !q
      ? croles
      : croles.filter((c) => c.toLowerCase().includes(q) || (clientePorCrol[c] || "").toLowerCase().includes(q));
    return base.slice(0, 60);
  }, [q, croles, clientePorCrol]);

  const abrir = () => {
    if (inpRef.current) {
      const r = inpRef.current.getBoundingClientRect();
      const abajo = window.innerHeight - r.bottom - 12;
      if (abajo >= 240 || abajo >= r.top) setMenuStyle({ top: "calc(100% + 6px)", bottom: "auto", maxHeight: Math.max(220, abajo) + "px" });
      else setMenuStyle({ bottom: "calc(100% + 6px)", top: "auto", maxHeight: Math.max(220, r.top - 12) + "px" });
    }
    setOpen(true);
  };

  const elegir = (c) => { onChange(c); setOpen(false); };

  return (
    <div className="crol-sel" ref={ref}>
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
      {open && (
        <div className="gdrop-menu crol-menu" style={menuStyle}>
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
        </div>
      )}
    </div>
  );
}
