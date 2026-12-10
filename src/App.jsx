import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NuevaOC from "./pages/NuevaOC";
import Etapa from "./pages/Etapa";
import Pendientes from "./pages/Pendientes";
import Cerradas from "./pages/Cerradas";
import Buscador from "./pages/Buscador";
import Reportes from "./pages/Reportes";
import Clientes from "./pages/Clientes";
import Notas from "./pages/Notas";
import Soporte from "./pages/Soporte";
import Ayuda from "./pages/Ayuda";
import { puedeVerPendientes } from "./constants/usuarios";

export default function App() {
  const { user, esAdmin } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <DataProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          {/* Solo admin puede crear */}
          <Route path="/nueva" element={esAdmin ? <NuevaOC /> : <Navigate to="/" replace />} />
          <Route path="/pendientes" element={<Pendientes />} />
          <Route path="/inicio" element={<Etapa etapa="Inicio" />} />
          <Route path="/seguimiento" element={<Etapa etapa="Seguimiento" />} />
          <Route path="/finalizados" element={<Etapa etapa="Finalizado" />} />
          <Route path="/cerradas" element={<Cerradas />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/pendientes-notas" element={puedeVerPendientes(user?.nombre) ? <Notas /> : <Navigate to="/" replace />} />
          <Route path="/buscador" element={<Buscador />} />
          <Route path="/soporte" element={<Soporte />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </DataProvider>
  );
}
