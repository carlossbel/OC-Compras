// Usuarios y roles del sistema.
// rol "admin"  -> acceso total (crear, editar, cerrar, eliminar)
// rol "lector" -> solo lectura (ver, filtrar, reportes)
//
// NOTA: esto es autenticación básica del lado del cliente para uso interno.
// Para seguridad real conviene migrar a Firebase Authentication.
export const USUARIOS = [
  // Administración (acceso total)
  // tema "rosa" -> interfaz en tonos rosas (en lugar del azul)
  { nombre: "Karla Arriaga", pass: "030226", rol: "admin", tema: "rosa" },
  { nombre: "Ana Garcia", pass: "020625", rol: "admin", tema: "turquesa" },
  // Sistemas (acceso total + puede administrar catálogos: agregar/borrar proveedores)
  { nombre: "Carlos Beltran", pass: "1312", rol: "admin", super: true, tema: "petroleo" },

  // Vendedores (solo lectura)
  { nombre: "Laura Valle", pass: "030625", rol: "lector", tema: "violeta" },
  { nombre: "Carlos Medina", pass: "251125", rol: "lector" },
  { nombre: "Jovanna Hernandez", pass: "181125", rol: "lector", tema: "violetazul" },
  { nombre: "Leonardo Ortega", pass: "030625", rol: "lector" },

  { nombre: "Miguel Rincon", pass: "1234", rol: "lector" },
  { nombre: "Josue Baruc", pass: "0000", rol: "lector" },

  // Solo lectura (contraseña temporal 0000 — actualizar)
  { nombre: "Cuauhtemoc Muñoz", pass: "0000", rol: "lector" },
  { nombre: "Mario Crisanto", pass: "0000", rol: "lector" },
  { nombre: "Barbara Perez", pass: "0000", rol: "lector" },
];

export const ROL_LABEL = {
  admin: "Administrador",
  lector: "Solo lectura",
};

const _norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
// Usuarios que ven y gestionan el apartado de Pendientes (notas).
export const USUARIOS_PENDIENTES = ["carlos beltran", "ana garcia", "karla arriaga"];
export const puedeVerPendientes = (nombre) => USUARIOS_PENDIENTES.includes(_norm(nombre));

// Usuarios que ven el dashboard GENERAL (todas las órdenes, no solo las suyas),
// aunque también sean vendedores.
export const USUARIOS_DASHBOARD_GENERAL = ["carlos beltran", "ana garcia", "karla arriaga"];
export const veDashboardGeneral = (nombre) => USUARIOS_DASHBOARD_GENERAL.includes(_norm(nombre));

// Usuarios a los que se les pueden levantar tickets desde Ayuda.
export const DESTINATARIOS_TICKET = ["Ana Garcia", "Mario Crisanto", "Karla Arriaga"];
export const atiendeTickets = (nombre) => DESTINATARIOS_TICKET.some((d) => _norm(d) === _norm(nombre));
