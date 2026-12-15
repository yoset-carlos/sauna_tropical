// frontend/src/pages/admin/UsuariosPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    Edit2,
    Shield,
    Check,
    X,
    Loader2
} from 'lucide-react';
import { Button, Card, Input, Badge, Spinner, CabeceraPagina } from '../../components/ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/useAuthStore'; // Asumimos que existe

export default function UsuariosPage() {
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState<{id:number} | null>(null);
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
        mutationFn: (data: Record<string, unknown>) => api.post('/admin/users', data),
        onSuccess: () => {
            toast.success('Usuario creado');
            setShowModal(false);
            resetForm();
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
        onError: (err: import('axios').AxiosError<{error?: {message?: string}; message?: string}>) => toast.error(err.response?.data?.message || 'Error al crear usuario')
    });

    const updateMutation = useMutation({
        mutationFn: (data: Record<string, unknown>) => api.post(`/admin/users/update?id=${editingUser?.id}`, data),
        onSuccess: () => {
            toast.success('Usuario actualizado');
            setShowModal(false);
            resetForm();
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
        onError: (err: import('axios').AxiosError<{error?: {message?: string}; message?: string}>) => toast.error(err.response?.data?.message || 'Error al actualizar')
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

    const handleEdit = (user: { id:number; username: string; nombre_completo: string; role_ids: string }) => {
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
        <div className="space-y-6">
            <CabeceraPagina
                titulo="Usuarios"
                descripcion="Administra el acceso del personal al sistema."
                contador={users ? `${users.length} usuarios` : undefined}
                acciones={<Button icon={<Plus className="size-4" />} onClick={() => { resetForm(); setShowModal(true); }}>
                    Nuevo usuario
                </Button>
                }
            />

            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {users?.map((user: { id: number; activo: number; nombre_completo: string; username: string; role_ids:string; roles: string }) => (
                    <Card key={user.id} className={`overflow-hidden ${!user.activo ? 'opacity-65' : ''}`}>
                        <div className="p-4">
                            <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="truncate font-bold text-sauna-ink">{user.nombre_completo}</h3>
                                        <p className="text-sm font-mono text-sauna-ink-secondary">@{user.username}</p>
                                    </div>
                                <Badge variant={user.activo ? 'success' : 'error'}>
                                    {user.activo ? 'Activo' : 'Inactivo'}
                                </Badge>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {user.roles.split(', ').map((rol: string) => (
                                    <span key={rol} className="flex items-center gap-1 rounded-full bg-sauna-accent-soft px-2 py-1 text-xs font-bold text-sauna-accent">
                                        <Shield className="size-3 shrink-0" />
                                        {rol}
                                    </span>
                                ))}
                            </div>

                            <div className="mt-4 flex gap-2 border-t border-sauna-border pt-3">
                                <Button
                                    variant="edit"
                                    className="flex-1 text-sm"
                                    icon={<Edit2 className="size-4" />}
                                    onClick={() => handleEdit(user)}
                                >
                                    Editar
                                </Button>
                                {user.id !== currentUser?.id && (
                                    <Button
                                        variant={user.activo ? 'secondary' : 'primary'}
                                        className={`flex-1 text-sm ${user.activo ? 'bg-sauna-danger-soft text-sauna-danger border-sauna-danger/20 hover:bg-sauna-danger-soft' : ''}`}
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
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-[var(--sauna-overlay)] p-4">
                    <Card className="relative max-h-[90vh] w-full max-w-md overflow-y-auto bg-sauna-elevated p-5 sombra-flotante sm:p-6">
                        <button
                            onClick={() => setShowModal(false)}
                            type="button"
                            aria-label="Cerrar"
                            className="absolute top-4 right-4 rounded-control p-2 text-sauna-ink-muted hover:bg-sauna-control focus-visible:outline-2 focus-visible:outline-sauna-green"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <h2 className="mb-5 text-xl font-bold text-sauna-ink">
                            {editingUser ? 'Editar usuario' : 'Nuevo usuario'}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-1">Nombre Completo</label>
                                <Input
                                    id="usuario-nombre"
                                    name="nombre_completo"
                                    value={formData.nombre_completo}
                                    onChange={e => setFormData({ ...formData, nombre_completo: e.target.value })}
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-1">Usuario (Login)</label>
                                <Input
                                    id="usuario-login"
                                    name="username"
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
                                    id="usuario-password"
                                    name="password"
                                    type="password"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    required={!editingUser}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-sauna-ink-secondary mb-2">Roles</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {roles?.map((rol: { id: number; nombre: string }) => {
                                        const isSelected = formData.roles.includes(rol.id);
                                        return (
                                            <button
                                                type="button"
                                                key={rol.id}
                                                onClick={() => handleRoleToggle(rol.id)}
                                                className={`flex min-h-10 items-center gap-2 rounded-[10px] border p-3 text-left
 ${isSelected ? 'border-sauna-green bg-sauna-green-soft text-sauna-green' : 'border-sauna-border bg-sauna-control text-sauna-ink-secondary'}
 `}
                                            >
                                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'bg-sauna-green border-sauna-green' : 'border-sauna-border-strong'}`}>
                                                    {isSelected && <Check className="size-3 text-sauna-on-accent" />}
                                                </div>
                                                <span className="text-sm font-bold">{rol.nombre}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end">
                                <Button type="button" variant="secondary" className="sm:min-w-28" onClick={() => setShowModal(false)}>
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="sm:min-w-28"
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
