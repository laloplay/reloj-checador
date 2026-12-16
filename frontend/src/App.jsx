import { Routes, Route, Navigate } from 'react-router-dom';

// Public Pages
import { CheckIn } from './pages/CheckIn';
import { DevicePending } from './pages/DevicePending';
import { PortalEmpleado } from './pages/PortalEmpleado';
import { AdminLogin } from './pages/Admin/Login';


// Admin Pages
import { AdminDashboard } from './pages/Admin/Dashboard';
import { AdminEmpleados } from './pages/Admin/Empleados';
import { AdminTurnos } from './pages/Admin/Turnos';
import { AdminSucursales } from './pages/Admin/Sucursales';
import { AdminPuestos } from './pages/Admin/Puestos';
import { AdminNomina } from './pages/Admin/Nomina';
import { AdminRegistros } from './pages/Admin/Registros';
import { AdminFestivos } from './pages/Admin/Festivos';
import { AdminAusencias } from './pages/Admin/Ausencias';
import { AdminDispositivos } from './pages/Admin/Dispositivos';
import { AdminUsuarios } from './pages/Admin/Usuarios';
import { AuthProvider } from './context/AuthContext';
import { DeviceProvider } from './context/DeviceContext';
import { AlertProvider } from './context/AlertContext';

// Components & Layouts
import { AdminLayout } from './layouts/AdminLayout';
import { PrivateRoute } from './components/PrivateRoute';
import { DeviceCheck } from './components/DeviceCheck';
import { SettingsOverlay } from './components/SettingsOverlay';
import { Snowfall } from 'falling-snow/react';

function App() {
    return (
      <>
        <Snowfall
          fullScreen
          count={100}
          flake="mixed"
          speed={0.8}
          wind={0.2}
          depth={0.8}
          zIndex={9999}
          autoStart={true}
          respectReducedMotion={false}
        />
        <AlertProvider>
          <AuthProvider>
            <DeviceProvider>
              <Routes>
              {/* Rutas de Dispositivo (Públicas, pero con DeviceCheck) */}
              <Route path="/" element={<DeviceCheck><CheckIn /></DeviceCheck>} />
              <Route path="/portal" element={<DeviceCheck><PortalEmpleado /></DeviceCheck>} />
              <Route path="/pending" element={<DevicePending />} />

              {/* Rutas de Administración */}
              <Route path="/admin/login" element={<DeviceCheck><AdminLogin /></DeviceCheck>} />

              <Route path="/admin" element={<DeviceCheck><PrivateRoute><AdminLayout /></PrivateRoute></DeviceCheck>}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="empleados" element={<AdminEmpleados />} />
                  <Route path="turnos" element={<AdminTurnos />} />
                  <Route path="sucursales" element={<AdminSucursales />} />
                  <Route path="ajustes" element={<SettingsOverlay />} />
                  <Route path="dispositivos" element={<AdminDispositivos />} />
                  <Route path="usuarios" element={<AdminUsuarios />} />
                  <Route path="puestos" element={<AdminPuestos />} />
                  <Route path="nomina" element={<AdminNomina />} />
                  <Route path="registros" element={<AdminRegistros />} />
                  <Route path="festivos" element={<AdminFestivos />} />
                  <Route path="ausencias" element={<AdminAusencias />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={
                <div className="apple-aqua-bg flex h-screen flex-col items-center justify-center px-4 text-[#F3FAFA]">
                  <div className="apple-glass-panel rounded-4xl px-10 py-9 text-center">
                    <h1 className="text-5xl font-semibold text-[#F3FAFA]">404</h1>
                    <p className="mt-2 text-sm text-[#F3FAFA]/80">Página no encontrada</p>
                    <a
                      href="/"
                      className="apple-glass-primary mt-6 inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-[#F3FAFA]"
                    >
                      Volver al inicio
                    </a>
                  </div>
                </div>
              } />
              </Routes>
            </DeviceProvider>
          </AuthProvider>
        </AlertProvider>
      </>
    );
}

export default App;
