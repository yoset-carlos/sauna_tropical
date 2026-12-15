// frontend/src/pages/auth/RoleSelectionPage.tsx
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { Card, Badge } from '../../components/ui';
import { UserCheck, ShieldCheck, ClipboardList, Utensils } from 'lucide-react';

const roleIcons: Record<string, import('lucide-react').LucideIcon> = {
    'ADMINISTRADOR': ShieldCheck,
    'SUPERVISOR': UserCheck,
    'RECEPCIONISTA': ClipboardList,
    'COCINA': Utensils,
};

export default function RoleSelectionPage() {
    const navigate = useNavigate();
    const { roles, setCurrentRole, isAuthenticated } = useAuthStore();

    if (!isAuthenticated()) return <Navigate to="/login" replace />;
    if (!roles || roles.length === 0) return <Navigate to="/login" replace />;

    const handleSelect = (role: (typeof roles)[number]) => {
        setCurrentRole(role);
        navigate('/dashboard');
    };

    return (
        <div className="min-h-screen bg-sauna-control flex items-center justify-center p-6">
            <div className="max-w-2xl w-full space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink">Selecciona tu Rol</h1>
                    <p className="text-sauna-ink-secondary">Para esta sesión, ¿qué funciones desempeñarás?</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {roles.map((role) => {
                        const roleNameUpper = role.nombre.toUpperCase();
                        const Icon = roleIcons[roleNameUpper] || UserCheck;
                        return (
                            <Card
                                key={role.id}
                                hoverable
                                onClick={() => handleSelect(role)}
                                className="flex flex-col items-center text-center p-8 space-y-4"
                            >
                                <div className="w-16 h-16 bg-sauna-green-soft rounded-modal flex items-center justify-center text-sauna-green">
                                    <Icon className="w-8 h-8" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-sauna-ink">{role.nombre}</h3>
                                    <Badge variant="success" className="mt-2">Activo</Badge>
                                </div>
                            </Card>
                        );
                    })}
                </div>

                <div className="text-center">
                    <button
                        onClick={() => navigate('/login')}
                        className="text-sauna-ink-muted hover:text-sauna-ink-secondary text-sm font-medium transition-colors"
                    >
                        ← Volver al login
                    </button>
                </div>
            </div>
        </div>
    );
}
