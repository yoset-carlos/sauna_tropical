// frontend/src/pages/admin/StaffManagementPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Edit, Shield, Trash2 } from 'lucide-react';
import { Card, Button, Input, Spinner, Badge } from '../../components/ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';
import { StaffEditModal } from '../../components/staff/StaffEditModal';
import { useConfirmacion } from '../../components/ui';

interface Usuario {
    id: number;
    username: string;
    nombre_completo: string;
    activo: boolean;
    roles: string;
    foto_perfil: string | null;
    disponible: boolean;
}

export default function StaffManagementPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const confirmar = useConfirmacion();
    const [selectedUser, setSelectedUser] = useState<Usuario | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const queryClient = useQueryClient();

    const { data: users, isLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await api.get('/admin/users');
            return res.data.data as Usuario[];
        }
    });

    const { data: roles } = useQuery({
        queryKey: ['roles'],
        queryFn: async () => {
            const res = await api.get('/admin/roles');
            return res.data.data;
        }
    });

    const toggleActivoMutation = useMutation({
        mutationFn: (id: number) => api.post(`/admin/users/toggle?id=${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('Estado actualizado');
        }
    });

    const eliminarMutation = useMutation({
        mutationFn: (id: number) => api.delete(`/admin/users/delete?id=${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('Usuario eliminado');
        },
        onError: (error: any) => {
            // El 409 con historial trae el detalle de en qué tablas hay rastro.
            // Se resume en el aviso para que no haya que adivinar por qué.
            const sobre = error.response?.data?.error;
            const historial = sobre?.details?.historial as Record<string, number> | undefined;
            const detalle = historial
                ? ` (${Object.entries(historial).map(([t, n]) => `${t}: ${n}`).join(', ')})`
                : '';
            toast.error((sobre?.message || 'Error al eliminar usuario') + detalle);
        }
    });

    const filteredUsers = users?.filter(u =>
        u.nombre_completo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.username.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleEdit = (user: Usuario) => {
        setSelectedUser(user);
        setShowEditModal(true);
    };

    const handleNew = () => {
        setSelectedUser(null);
        setShowEditModal(true);
    };

    const handleDelete = async (user: Usuario) => {
        const { ok } = await confirmar({
            titulo: `Eliminar a ${user.nombre_completo}`,
            descripcion:
                'No se puede deshacer. Si ya tiene movimientos registrados no se podrá borrar: '
                + 'desactívalo en su lugar y conservarás su historial.',
            tono: 'peligro',
            textoConfirmar: 'Eliminar usuario',
        });
        if (!ok) return;

        eliminarMutation.mutate(user.id);
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-sauna-ink tracking-tight">Gestión de Personal</h1>
                    <p className="text-sauna-ink-secondary font-medium">Administrar usuarios y roles</p>
                </div>
                <div className="flex gap-3">
                    <Input
                        placeholder="Buscar personal..."
                        className="w-full md:w-80"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Button icon={<UserPlus className="w-5 h-5" />} onClick={handleNew}>
                        Nuevo Usuario
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="h-96 flex items-center justify-center"><Spinner size="lg" /></div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {filteredUsers?.map((user) => (
                        <Card key={user.id} className="p-6 hover:shadow-lg transition-colors">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    {user.foto_perfil ? (
                                        <img
                                            src={user.foto_perfil}
                                            alt={user.nombre_completo}
                                            className="w-16 h-16 rounded-full object-cover border-2 border-sauna-green"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 rounded-full bg-sauna-green flex items-center justify-center text-sauna-on-accent font-bold text-2xl">
                                            {user.nombre_completo.charAt(0)}
                                        </div>
                                    )}
                                    <div>
                                        <h3 className="text-lg font-bold text-sauna-ink">{user.nombre_completo}</h3>
                                        <p className="text-sm text-sauna-ink-secondary">@{user.username}</p>
                                        <div className="flex gap-2 mt-2">
                                            {user.roles?.split(', ').map((role, idx) => (
                                                <Badge key={idx} variant="info" className="text-xs">
                                                    <Shield className="w-3 h-3 mr-1" />
                                                    {role}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">

                                    <div className="text-right mr-4">
                                        <p className="text-xs text-sauna-ink-secondary mb-1">Estado</p>
                                        <button
                                            onClick={() => toggleActivoMutation.mutate(user.id)}
                                            className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${user.activo
                                                ? 'bg-sauna-green-soft text-sauna-green hover:bg-sauna-green-hover'
                                                : 'bg-sauna-danger-soft text-sauna-danger hover:bg-sauna-danger'
                                                }`}
                                        >
                                            {user.activo ? 'Activo' : 'Inactivo'}
                                        </button>
                                    </div>

                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        icon={<Edit className="w-4 h-4" />}
                                        onClick={() => handleEdit(user)}
                                    >
                                        Editar
                                    </Button>

                                    <Button
                                        variant="danger"
                                        size="sm"
                                        icon={<Trash2 className="w-4 h-4" />}
                                        isLoading={eliminarMutation.isPending && eliminarMutation.variables === user.id}
                                        onClick={() => handleDelete(user)}
                                    >
                                        Eliminar
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ))}

                    {filteredUsers?.length === 0 && (
                        <div className="col-span-full py-20 text-center">
                            <p className="text-sauna-ink-muted font-medium">No se encontraron usuarios</p>
                        </div>
                    )}
                </div>
            )}

            {showEditModal && (
                <StaffEditModal
                    user={selectedUser}
                    roles={roles || []}
                    onClose={() => {
                        setShowEditModal(false);
                        setSelectedUser(null);
                    }}
                />
            )}


        </div>
    );
}
