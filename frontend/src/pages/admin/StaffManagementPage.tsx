// frontend/src/pages/admin/StaffManagementPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Edit, Trash2 } from 'lucide-react';
import { Button, Input, Spinner, Badge, CabeceraPagina, EstadoVacio } from '../../components/ui';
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
        onError: (error: import('axios').AxiosError<{error?: {message?: string;details?:{historial?:Record<string,number>}}; message?: string}>) => {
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
        <div className="space-y-6">
            <CabeceraPagina
                titulo="Personal"
                descripcion="Administra usuarios, roles y acceso al sistema."
                contador={filteredUsers ? `${filteredUsers.length} usuarios` : undefined}
                acciones={(
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                    <Input
                        placeholder="Buscar personal..."
                        aria-label="Buscar personal"
                        name="buscar-personal"
                        className="w-full sm:w-64"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Button icon={<UserPlus className="size-4" />} onClick={handleNew}>
                        Nuevo usuario
                    </Button>
                    </div>
                )}
            />

            {isLoading ? (
                <div className="h-96 flex items-center justify-center"><Spinner size="lg" /></div>
            ) : (
                <div className="divide-y divide-sauna-border border-y border-sauna-border">
                    {filteredUsers?.map((user) => (
                        <div key={user.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-center gap-3">
                                    {user.foto_perfil ? (
                                        <img
                                            src={user.foto_perfil}
                                            alt={user.nombre_completo}
                                            className="size-11 shrink-0 rounded-[10px] object-cover outline outline-1 -outline-offset-1 outline-sauna-border"
                                        />
                                    ) : (
                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-sauna-accent-soft font-bold text-sauna-accent">
                                            {user.nombre_completo.charAt(0)}
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <h3 className="truncate font-bold text-sauna-ink">{user.nombre_completo}</h3>
                                        <p className="font-mono text-sm text-sauna-ink-secondary">@{user.username}</p>
                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                            {user.roles?.split(', ').map((role, idx) => (
                                                <Badge key={idx} variant="neutral">
                                                    {role}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                    <div>
                                        <button
                                            type="button"
                                            onClick={() => toggleActivoMutation.mutate(user.id)}
                                            className={`min-h-8 rounded-full px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sauna-green ${user.activo
                                                ? 'bg-sauna-green-soft text-sauna-green'
                                                : 'bg-sauna-danger-soft text-sauna-danger'
                                                }`}
                                        >
                                            {user.activo ? 'Activo' : 'Inactivo'}
                                        </button>
                                    </div>

                                    <Button
                                        variant="edit"
                                        size="sm"
                                        icon={<Edit className="size-4" />}
                                        onClick={() => handleEdit(user)}
                                    >
                                        Editar
                                    </Button>

                                    <Button
                                        variant="danger"
                                        size="sm"
                                        icon={<Trash2 className="size-4" />}
                                        isLoading={eliminarMutation.isPending && eliminarMutation.variables === user.id}
                                        onClick={() => handleDelete(user)}
                                    >
                                        Eliminar
                                    </Button>
                                </div>
                        </div>
                    ))}

                    {filteredUsers?.length === 0 && (
                        <EstadoVacio titulo="No se encontraron usuarios" explicacion="Prueba con otro nombre o usuario." />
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
