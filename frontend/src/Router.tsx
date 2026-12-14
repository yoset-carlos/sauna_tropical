import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { useAuthStore } from './store/useAuthStore';
import { inicioDe } from './components/layout/navegacion';

import LoginPage from './pages/auth/LoginPage';
import RoleSelectionPage from './pages/auth/RoleSelectionPage';
import DashboardPage from './pages/DashboardPage';
import NewIngresoPage from './pages/ingresos/NewIngresoPage';
import ActiveAccountsPage from './pages/ActiveAccountsPage';
import CajaPage from './pages/CajaPage';
import ProductosPage from './pages/ProductosPage';
import ReservasPage from './pages/ReservasPage';
import ReportesPage from './pages/ReportesPage';
import HistorialVentasPage from './pages/HistorialVentasPage';
import ConfiguracionPage from './pages/admin/ConfiguracionPage';
import FacturacionPage from './pages/admin/FacturacionPage';
import PerdidasPage from './pages/PerdidasPage';
import BoletaViewPage from './pages/BoletaViewPage';
import StaffManagementPage from './pages/admin/StaffManagementPage';


const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const { token, currentRole } = useAuthStore();

    if (!token) return <Navigate to="/login" replace />;
    if (!currentRole) return <Navigate to="/role-selection" replace />;

    return <>{children}</>;
};

/**
 * Roles con acceso a las pantallas que NO son de administración.
 *
 * COCINA queda fuera a propósito: solo necesita ver el dashboard, las cuentas
 * activas, el historial y los productos. El menú lateral ya filtra así
 * (`Sidebar.tsx`), pero filtrar el menú **no protege la ruta**: bastaba escribir
 * la URL para entrar. Esto lo cierra.
 */
const ROLES_OPERACION = ['ADMINISTRADOR', 'RECEPCIONISTA', 'GERENTE'];

/** Solo administración: alta de personal y configuración del sistema. */
const ROLES_ADMIN = ['ADMINISTRADOR'];

/**
 * Deja pasar solo a los roles indicados; al resto los devuelve al dashboard.
 *
 * Es una barrera de comodidad, NO de seguridad: cualquiera puede saltársela
 * llamando a la API directamente. La protección de verdad está en el servidor
 * (`RequiereRol`). Esta evita que alguien llegue por error a una pantalla que no
 * le corresponde y se encuentre con errores raros.
 */
const SoloRoles = ({ roles, children }: { roles: string[]; children: React.ReactNode }) => {
    const { token, currentRole } = useAuthStore();

    if (!token) return <Navigate to="/login" replace />;
    if (!currentRole) return <Navigate to="/role-selection" replace />;
    if (!roles.includes(currentRole.nombre.toUpperCase())) {
        return <Navigate to="/dashboard" replace />;
    }

    return <>{children}</>;
};

/**
 * Guardián para pantallas que se imprimen: exige sesión pero NO el layout.
 *
 * La boleta se abre en una pestaña aparte y se manda a imprimir, así que no
 * puede colgar del layout protegido —saldría con el menú lateral dentro del
 * papel—. Pero pública tampoco puede ser: el `id` es un correlativo, y estando
 * abierta bastaba iterarlo para extraer 1.185 boletas con 965 DNIs de clientes.
 *
 * A diferencia de `ProtectedRoute` no exige rol elegido: para ver un
 * comprobante da igual con qué sombrero entres.
 */
const SoloConSesion = ({ children }: { children: React.ReactNode }) => {
    const { token } = useAuthStore();

    if (!token) return <Navigate to="/login" replace />;

    return <>{children}</>;
};

export function Router() {
    const { token, currentRole } = useAuthStore();

    return (
        <BrowserRouter>
            <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/role-selection" element={<RoleSelectionPage />} />

                {/* Sin layout, para poder imprimirla, pero exige sesión. */}
                <Route path="/boleta/:id" element={<SoloConSesion><BoletaViewPage /></SoloConSesion>} />

                {/* Protected Routes */}
                <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
                    {/* Cocina aterriza en Cuentas activas, no en el resumen
                        financiero: es donde empieza su trabajo. */}
                    <Route index element={<Navigate to={inicioDe(currentRole?.nombre)} replace />} />

                    {/* Accesibles para todos los roles, COCINA incluida. */}
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="ingresos" element={<ActiveAccountsPage />} />
                    <Route path="ingresos/historial" element={<HistorialVentasPage />} />
                    <Route path="productos" element={<ProductosPage />} />

                    {/* Operación: COCINA no entra. Mismo criterio que el menú. */}
                    <Route path="ingresos/nuevo" element={<SoloRoles roles={ROLES_OPERACION}><NewIngresoPage /></SoloRoles>} />

                    {/* Reservas ya no aparece en ningún menú (módulo 13: ocultar,
                        no eliminar). La ruta sigue registrada y protegida para
                        poder reactivar el módulo sin recuperar código borrado. */}
                    <Route path="reservas" element={<SoloRoles roles={ROLES_OPERACION}><ReservasPage /></SoloRoles>} />
                    <Route path="reportes" element={<SoloRoles roles={ROLES_OPERACION}><ReportesPage /></SoloRoles>} />
                    <Route path="caja" element={<SoloRoles roles={ROLES_OPERACION}><CajaPage /></SoloRoles>} />
                    <Route path="perdidas" element={<SoloRoles roles={['ADMINISTRADOR', 'RECEPCIONISTA']}><PerdidasPage /></SoloRoles>} />

                    {/* Administración: solo ADMINISTRADOR. */}
                    <Route path="admin/personal" element={<SoloRoles roles={ROLES_ADMIN}><StaffManagementPage /></SoloRoles>} />
                    <Route path="admin/configuracion" element={<SoloRoles roles={ROLES_ADMIN}><ConfiguracionPage /></SoloRoles>} />
                    <Route path="admin/facturacion" element={<SoloRoles roles={ROLES_ADMIN}><FacturacionPage /></SoloRoles>} />
                </Route>

                {/* Redirect to appropriate page based on auth status */}
                <Route path="*" element={<Navigate to={token ? inicioDe(currentRole?.nombre) : "/login"} replace />} />
            </Routes>
        </BrowserRouter>
    );
}
