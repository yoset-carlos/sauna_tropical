// frontend/src/pages/admin/UsuariosPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Users,
    Plus,
    Edit2,
    Shield,
    Check,
    X,
    Loader2
} from 'lucide-react';
import { Button, Card, Input, Badge, Spinner } from '../../components/ui'; // Ajustar import según estructura del proyecto
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/useAuthStore'; // Asumimos que existe

export default function UsuariosPage() {
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);
    const queryClient = useQueryClient();
    const { user: currentUser } = useAuthStore();

    // Form states
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        nombre_completo: '',
        roles: [] as number[],
    });

    const { data: users, isLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await api.get('/admin/users');
            return res.data.data;
        }
    });

    const { data: roles } = useQuery({
        queryKey: ['roles'],
        queryFn: async () => {
            const res = await api.get('/admin/roles');
            return res.data.data;
        }
    });

    const createMutation = useMutation({
        mutationFn: (data: any) => api.post('/admin/users', data),
        onSuccess: () => {
            toast.success('Usuario creado');
            setShowModal(false);
            resetForm();
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
        onError: (err: any) => toast.error(err.response?.data?.message || 'Error al crear usuario')
    });

    const updateMutation = useMutation({
        mutationFn: (data: any) => api.post(`/admin/users/update?id=${editingUser.id}`, data),
        onSuccess: () => {
            toast.success('Usuario actualizado');
            setShowModal(false);
            resetForm();
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
        onError: (err: any) => toast.error(err.response?.data?.message || 'Error al actualizar')
    });

    const toggleMutation = useMutation({
        mutationFn: (id: number) => api.post(`/admin/users/toggle?id=${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('Estado cambiado');
        }
    });

    const resetForm = () => {
        setFormData({
            username: '',
            password: '',
            nombre_completo: '',
            roles: [],
        });
        setEditingUser(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingUser) {
            updateMutation.mutate(formData);
        } else {
            createMutation.mutate(formData);
        }
    };

    const handleEdit = (user: any) => {
        setEditingUser(user);
        setFormData({
            username: user.username,
            password: '', // Password empty on edit
            nombre_completo: user.nombre_completo,
            // role_ids viene concatenado "1,2", convertir a array
            roles: user.role_ids ? user.role_ids.split(',').map(Number) : []
        });
        setShowModal(true);
    };

    const handleRoleToggle = (rolId: number) => {
        setFormData(prev => {
            const exists = prev.roles.includes(rolId);
            if (exists) return { ...prev, roles: prev.roles.filter(id => id !== rolId) };
            return { ...prev, roles: [...prev.roles, rolId] };
        });
    };

    if (isLoading) return <div className="flex h-96 items-center justify-center"><Spinner size="lg" /></div>;

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink tracking-tight">Gestión de Usuarios</h1>
                    <p className="text-sauna-ink-secondary font-medium">Administra el acceso del personal al sistema</p>
                </div>
                <Button icon={<Plus className="w-5 h-5" />} onClick={() => { resetForm(); setShowModal(true); }}>
                    Nuevo Usuario
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {users?.map((user: any) => (
                    <Card key={user.id} className={`overflow-hidden transition-all hover:shadow-lg ${!user.activo ? 'opacity-60 grayscale' : ''}`}>
                        <div className="p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`p-3 rounded-full ${user.activo ? 'bg-sauna-green-soft text-sauna-green' : 'bg-sauna-danger-soft text-sauna-danger'}`}>
                                        <Users className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg text-sauna-ink">{user.nombre_completo}</h3>
                                        <p className="text-sm font-mono text-sauna-ink-secondary">@{user.username}</p>
                                    </div>
                                </div>
                                <Badge variant={user.activo ? 'success' : 'error'}>
                                    {user.activo ? 'Activo' : 'Inactivo'}
                                </Badge>
                            </div>

                            <div className="flex flex-wrap gap-2 mb-6">
                                {user.roles.split(', ').map((rol: string) => (
                                    <span key={rol} className="px-2 py-1 bg-sauna-control text-sauna-ink-secondary text-xs font-bold rounded-lg flex items-center gap-1">
                                        <Shield className="w-3 h-3" />
                                        {rol}
                                    </span>
                                ))}
                            </div>

                            <div className="flex gap-2 pt-4 border-t border-sauna-border">
                                <Button
                                    variant="secondary"
                                    className="flex-1 text-xs"
                                    icon={<Edit2 className="w-3.5 h-3.5" />}
                                    onClick={() => handleEdit(user)}
                                >
                                    Editar
                                </Button>
                                {user.id !== currentUser?.id && (
                                    <Button
                                        variant={user.activo ? 'secondary' : 'primary'}
                                        className={`flex-1 text-xs ${user.activo ? 'bg-sauna-danger-soft text-sauna-danger border-sauna-danger/20 hover:bg-sauna-danger-soft' : ''}`}
                                        onClick={() => toggleMutation.mutate(user.id)}
                                        disabled={toggleMutation.isPending}
                                    >
                                        {user.activo ? 'Desactivar' : 'Activar'}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--sauna-overlay)] p-4 animate-in fade-in duration-200">
                    <Card className="w-full max-w-md p-6 bg-sauna-elevated sombra-flotante relative">
                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute top-4 right-4 p-1 hover:bg-sauna-control rounded-full text-sauna-ink-muted"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <h2 className="text-2xl font-bold text-sauna-ink mb-6">
                            {editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-1">Nombre Completo</label>
                                <Input
                                    value={formData.nombre_completo}
                                    onChange={e => setFormData({ ...formData, nombre_completo: e.target.value })}
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-1">Usuario (Login)</label>
                                <Input
                                    value={formData.username}
                                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                                    disabled={!!editingUser}
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-1">
                                    {editingUser ? 'Nueva Contraseña (Opcional)' : 'Contraseña'}
                                </label>
                                <Input
                                    type="password"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    required={!editingUser}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-2">Roles</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {roles?.map((rol: any) => {
                                        const isSelected = formData.roles.includes(rol.id);
                                        return (
                                            <div
                                                key={rol.id}
                                                onClick={() => handleRoleToggle(rol.id)}
                                                className={`cursor-pointer p-3 rounded-xl border-2 transition-all flex items-center gap-2
                                                    ${isSelected ? 'border-sauna-green bg-sauna-green-soft text-sauna-green' : 'border-sauna-border bg-sauna-surface text-sauna-ink-secondary hover:border-sauna-green/20'}
                                                `}
                                            >
                                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'bg-sauna-green border-sauna-green' : 'border-sauna-border-strong'}`}>
                                                    {isSelected && <Check className="w-3 h-3 text-sauna-on-accent" />}
                                                </div>
                                                <span className="text-sm font-bold">{rol.nombre}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <Button type="button" variant="secondary" className="flex-1" onClick={() => setShowModal(false)}>
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="flex-1"
                                    disabled={createMutation.isPending || updateMutation.isPending}
                                >
                                    {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                    Guardar
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}
        </div>
    );
}
