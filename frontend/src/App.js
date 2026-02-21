import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { AdminLayout } from "./components/AdminLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Toaster } from "./components/ui/sonner";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Catalogo from "./pages/Catalogo";
import Habitaciones from "./pages/Habitaciones";
import HabitacionDetalle from "./pages/HabitacionDetalle";
import TiposHabitacion from "./pages/TiposHabitacion";
import AmenitiesPage from "./pages/AmenitiesPage";
import Tarifas from "./pages/Tarifas";
import Temporadas from "./pages/Temporadas";
import OverridesFecha from "./pages/OverridesFecha";
import Reservas from "./pages/Reservas";
import Facturacion from "./pages/Facturacion";
import Configuracion from "./pages/Configuracion";
import Productos from "./pages/Productos";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Navigate to="/catalogo" replace />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/login" element={<Login />} />

          {/* Admin / Reception */}
          <Route path="/" element={
            <ProtectedRoute roles={["admin", "reception"]}>
              <AdminLayout />
            </ProtectedRoute>
          }>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="habitaciones" element={<Habitaciones />} />
            <Route path="habitaciones/:id" element={<HabitacionDetalle />} />
            <Route path="tipos-habitacion" element={<TiposHabitacion />} />
            <Route path="amenities" element={<AmenitiesPage />} />
            <Route path="productos" element={<Productos />} />
            <Route path="tarifas" element={<Tarifas />} />
            <Route path="temporadas" element={<Temporadas />} />
            <Route path="overrides-fecha" element={<OverridesFecha />} />
            <Route path="reservas" element={<Reservas />} />
            <Route path="facturacion/:reservaId" element={<Facturacion />} />
            <Route path="configuracion" element={<Configuracion />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </AuthProvider>
  );
}

export default App;
