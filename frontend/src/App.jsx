import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { ROLES } from './config/navigation.js';
import { AuthProvider } from './context/AuthContext.jsx';
import CategoriasPage from './pages/CategoriasPage.jsx';
import CortePage from './pages/CortePage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import DeudoresPage from './pages/DeudoresPage.jsx';
import HistorialPage from './pages/HistorialPage.jsx';
import InventarioPage from './pages/InventarioPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PosPage from './pages/PosPage.jsx';
import ProveedoresPage from './pages/ProveedoresPage.jsx';
import UsuariosPage from './pages/UsuariosPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.CAJERO]} />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/pos" element={<PosPage />} />
              <Route path="/historial" element={<HistorialPage />} />
              <Route path="/deudores" element={<DeudoresPage />} />

              <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/inventario" element={<InventarioPage />} />
                <Route path="/categorias" element={<CategoriasPage />} />
                <Route path="/proveedores" element={<ProveedoresPage />} />
                <Route path="/corte" element={<CortePage />} />
                <Route path="/usuarios" element={<UsuariosPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
