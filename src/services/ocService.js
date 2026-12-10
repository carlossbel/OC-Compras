import {
  collection,
  addDoc,
  updateDoc,
  doc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { etapaDeEstado } from "../utils/format";

const COL = "ordenes";

// Suscripción en tiempo real a todas las órdenes
export function suscribirOrdenes(callback) {
  const q = query(collection(db, COL), orderBy("creadoEn", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(rows);
    },
    (err) => {
      console.error("Error al leer órdenes:", err);
      callback([]);
    }
  );
}

export async function crearOrden(data) {
  const estadoEnvio = data.estadoEnvio || "Pendiente";
  const payload = {
    ...data,
    estadoEnvio,
    etapa: etapaDeEstado(estadoEnvio),
    cerrada: false,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  };
  return addDoc(collection(db, COL), payload);
}

export async function actualizarOrden(id, data) {
  const patch = { ...data, actualizadoEn: serverTimestamp() };
  if (data.estadoEnvio) patch.etapa = etapaDeEstado(data.estadoEnvio);
  return updateDoc(doc(db, COL, id), patch);
}

export async function cambiarEstado(id, estadoEnvio) {
  return updateDoc(doc(db, COL, id), {
    estadoEnvio,
    etapa: etapaDeEstado(estadoEnvio),
    actualizadoEn: serverTimestamp(),
  });
}

export async function cerrarOrden(id) {
  return updateDoc(doc(db, COL, id), {
    cerrada: true,
    fechaCierre: new Date().toISOString(),
    actualizadoEn: serverTimestamp(),
  });
}

export async function reabrirOrden(id) {
  return updateDoc(doc(db, COL, id), {
    cerrada: false,
    fechaCierre: null,
    actualizadoEn: serverTimestamp(),
  });
}

export async function eliminarOrden(id) {
  return deleteDoc(doc(db, COL, id));
}

// ---- Catálogo de proveedores (agregados por los usuarios) ----
const COL_PROV = "proveedores";

export function suscribirProveedores(callback) {
  const q = query(collection(db, COL_PROV), orderBy("nombre"));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => { console.error("Error al leer proveedores:", err); callback([]); }
  );
}

export async function crearProveedor(nombre) {
  return addDoc(collection(db, COL_PROV), { nombre: nombre.trim(), creadoEn: serverTimestamp() });
}

export async function eliminarProveedor(id) {
  return deleteDoc(doc(db, COL_PROV, id));
}

// ---- Clientes (asignados a cada vendedor) ----
const COL_CLI = "clientes";

export function suscribirClientes(callback) {
  const q = query(collection(db, COL_CLI), orderBy("nombre"));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => { console.error("Error al leer clientes:", err); callback([]); }
  );
}

export async function crearCliente(nombre, vendedor) {
  return addDoc(collection(db, COL_CLI), { nombre: nombre.trim(), vendedor: vendedor || "", creadoEn: serverTimestamp() });
}

export async function editarCliente(id, nombre) {
  return updateDoc(doc(db, COL_CLI, id), { nombre: nombre.trim(), actualizadoEn: serverTimestamp() });
}

export async function eliminarCliente(id) {
  return deleteDoc(doc(db, COL_CLI, id));
}

// ---- Pendientes / Notas (solo Karla, Ana, Carlos) ----
const COL_NOTAS = "notas";

export function suscribirNotas(callback) {
  const q = query(collection(db, COL_NOTAS), orderBy("creadoEn", "desc"));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => { console.error("Error al leer notas:", err); callback([]); }
  );
}

export async function crearNota(data) {
  return addDoc(collection(db, COL_NOTAS), {
    texto: (data.texto || "").trim(),
    urgencia: data.urgencia || "media",
    referencia: (data.referencia || "").trim(),
    autor: data.autor || "",
    hecho: false,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
}

export async function actualizarNota(id, data) {
  return updateDoc(doc(db, COL_NOTAS, id), { ...data, actualizadoEn: serverTimestamp() });
}

export async function eliminarNota(id) {
  return deleteDoc(doc(db, COL_NOTAS, id));
}

// ---- Tickets (preguntas a Ana / Mario / Karla sobre una CROL) ----
const COL_TICKETS = "tickets";

export function suscribirTickets(callback) {
  const q = query(collection(db, COL_TICKETS), orderBy("creadoEn", "desc"));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => { console.error("Error al leer tickets:", err); callback([]); }
  );
}

export async function crearTicket(data) {
  return addDoc(collection(db, COL_TICKETS), {
    para: data.para || "",
    crol: (data.crol || "").trim(),
    mensaje: (data.mensaje || "").trim(),
    urgencia: data.urgencia || "media",
    imagen: data.imagen || "",
    autor: data.autor || "",
    estado: "abierto",
    respuesta: "",
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
}

export async function actualizarTicket(id, data) {
  return updateDoc(doc(db, COL_TICKETS, id), { ...data, actualizadoEn: serverTimestamp() });
}

export async function eliminarTicket(id) {
  return deleteDoc(doc(db, COL_TICKETS, id));
}
