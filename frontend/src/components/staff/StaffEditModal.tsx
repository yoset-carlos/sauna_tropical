import type { ErrorApi } from '../../api/error';
// frontend/src/components/staff/StaffEditModal.tsx
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Input, Modal, Spinner } from '../ui';
import api from '../../api/axios.config';
import { mensajeLlaves, useControlLlaves } from '../../hooks/useControlLlaves';

interface Props {
    user: { id: number; username: string; nombre_completo: string; foto_perfil: string | null; role_ids?: string | null } | null;
    roles: { id: number; nombre: string; descripcion: string }[];
    onClose: () => void;
}

const PERMISOS_LLAVES = [
    {
        codigo: 'PERDIDA',
        label: 'Reportar pérdida',
        desc: 'Marcar llaves como extraviadas y registrar penalidad.',
    },
    {
        codigo: 'RECUPERACION',
        label: 'Recuperar llave',
        desc: 'Reactivar llaves que estaban marcadas como perdidas.',
    },
    {
        codigo: 'HISTORIAL',
        label: 'Ver historial',
        desc: 'Consultar movimientos y asignaciones de cada llave.',
    },
] as const;

export function StaffEditModal({ user, roles, onClose }: Props) {
    const [formData, setFormData] = useState(() => ({
        username: user?.username || '',
        nombre_completo: user?.nombre_completo || '',
        password: '',
        foto_perfil: user?.foto_perfil || '',
        roles: user?.role_ids ? user.role_ids.split(',').map(Number) : ([] as number[]),
    }));
    const [edicionPermisos, setEdicionPermisos] = useState<string[] | null>(null);
    const permisosTocados = edicionPermisos !== null;
    const queryClient = useQueryClient();

    const { data: controlLlaves } = useControlLlaves();
    const esNumeracion = controlLlaves?.modalidad === 'NUMERACION';

    const permisosQuery = useQuery<string[]>({
        queryKey: ['llaves', 'permisos', user?.id ?? null],
        queryFn: async () => (await api.get('/llaves/permisos', { params: { usuario_id: user?.id } })).data.data,
        enabled: !!user?.id && esNumeracion,
    });

    const permisosLlaves = edicionPermisos ?? permisosQuery.data ?? [];

    const saveMutation = useMutation({
        mutationFn: async (data: Record<string, unknown>) => {
            const res = user
                ? await api.post(`/admin/users/update?id=${user.id}`, data)
                : await api.post('/admin/users', data);

            const targetId = user ? user.id : Number(res.data?.data?.id || 0);
            const debeGuardarPermisos =
                esNumeracion &&
                targetId > 0 &&
                (permisosTocados || (!user && permisosLlaves.length > 0));

            if (debeGuardarPermisos) {
                try {
                    await api.post('/llaves/permisos', {
                        usuario_id: targetId,
                        permisos: permisosLlaves,
                    });
                } catch (err) {
                    toast.error(mensajeLlaves(err));
                }
            }
            return res;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            queryClient.invalidateQueries({ queryKey: ['llaves'] });
            toast.success(user ? 'Usuario actualizado' : 'Usuario creado');
            onClose();
        },
        onError: (error: ErrorApi) => {
            toast.error(error.response?.data?.error?.message || 'Error al guardar');
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.nombre_completo) {
            toast.error('El nombre completo es requerido');
            return;
        }

        if (!user && !formData.username) {
            toast.error('El nombre de usuario es requerido');
            return;
        }

        if (!user && !formData.password) {
            toast.error('La contraseña es requerida para nuevos usuarios');
            return;
        }

        saveMutation.mutate(formData);
    };

    const handleRoleToggle = (roleId: number) => {
        setFormData((prev) => ({
            ...prev,
            roles: prev.roles.includes(roleId) ? prev.roles.filter((r) => r !== roleId) : [...prev.roles, roleId],
        }));
    };

    const togglePermisoLlave = (codigo: string, checked: boolean) => {
        setEdicionPermisos((edicion) => {
            const prev = edicion ?? permisosQuery.data ?? [];
            return checked ? [...new Set([...prev, codigo])] : prev.filter((x) => x !== codigo);
        });
    };

    const tieneRolAdmin = roles.some(
        (r) => formData.roles.includes(r.id) && r.nombre.toUpperCase() === 'ADMINISTRADOR'
    );

    return (
        <Modal isOpen={true} onClose={onClose} size="lg" title={user ? 'Editar usuario' : 'Nuevo usuario'}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <p className="text-sm text-sauna-ink-secondary">
                    {user
                        ? 'Actualiza la información, roles y permisos del personal.'
                        : 'Registra un nuevo miembro del equipo.'}
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                        id="staff-nombre"
                        name="nombre_completo"
                        label="Nombre Completo *"
                        value={formData.nombre_completo}
                        onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
                        required
                    />
                    <Input
                        id="staff-usuario"
                        name="username"
                        label="Nombre de Usuario *"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        disabled={!!user}
                        required={!user}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <Input
                        id="staff-password"
                        name="password"
                        label={user ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder={user ? 'Dejar vacío para no cambiar' : ''}
                        required={!user}
                    />
                </div>

                <div className="space-y-2">
                    <Input
                        id="staff-foto"
                        name="foto_perfil"
                        label="URL de foto de perfil"
                        type="url"
                        value={formData.foto_perfil}
                        onChange={(e) => setFormData({ ...formData, foto_perfil: e.target.value })}
                        placeholder="https://ejemplo.com/foto.jpg"
                    />
                    {formData.foto_perfil && (
                        <div className="flex justify-center">
                            <img
                                src={formData.foto_perfil}
                                alt="Preview"
                                className="size-20 rounded-[10px] object-cover outline outline-1 -outline-offset-1 outline-sauna-border"
                                onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = 'none';
                                    toast.error('URL de imagen inválida');
                                }}
                            />
                        </div>
                    )}
                </div>

                <div>
                    <p className="mb-2 text-sm font-semibold text-sauna-ink-secondary">Roles / Permisos</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {roles.map((role) => (
                            <label
                                key={role.id}
                                className={`flex cursor-pointer items-center gap-3 rounded-[10px] border p-3 transition-colors ${
                                    formData.roles.includes(role.id)
                                        ? 'border-sauna-green bg-sauna-green-soft'
                                        : 'border-sauna-border bg-sauna-control hover:bg-sauna-control/80'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={formData.roles.includes(role.id)}
                                    onChange={() => handleRoleToggle(role.id)}
                                    className="size-5 rounded text-sauna-green focus:ring-sauna-green sm:size-4"
                                />
                                <span
                                    className={`font-medium ${
                                        formData.roles.includes(role.id)
                                            ? 'text-sauna-green'
                                            : 'text-sauna-ink-secondary'
                                    }`}
                                >
                                    {role.nombre}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Permisos especiales de llaves integrados directamente aquí */}
                {esNumeracion && (
                    <div className="space-y-2.5 rounded-card border border-sauna-border bg-sauna-control/40 p-4">
                        <div className="flex items-center justify-between gap-2">
                            <p className="flex items-center gap-2 text-sm font-bold text-sauna-ink">
                                <KeyRound className="size-4 text-amber-500" />
                                <span>Permisos especiales de llaves</span>
                            </p>
                            {permisosQuery.isLoading && <Spinner size="sm" />}
                        </div>

                        {tieneRolAdmin && (
                            <p className="text-xs text-sauna-ink-muted">
                                El rol Administrador ya tiene acceso completo. Estos permisos aplican cuando opere con
                                otro rol (ej. Recepcionista).
                            </p>
                        )}

                        <div className="grid grid-cols-1 gap-2">
                            {PERMISOS_LLAVES.map((p) => {
                                const activo = permisosLlaves.includes(p.codigo);
                                return (
                                    <label
                                        key={p.codigo}
                                        className={`flex cursor-pointer items-start gap-3 rounded-[10px] border p-3 transition-colors ${
                                            activo
                                                ? 'border-amber-500/45 bg-amber-500/10'
                                                : 'border-sauna-border bg-sauna-surface hover:bg-sauna-control'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={activo}
                                            disabled={permisosQuery.isLoading}
                                            onChange={(e) => togglePermisoLlave(p.codigo, e.target.checked)}
                                            className="mt-0.5 size-4 accent-amber-500"
                                        />
                                        <div className="min-w-0">
                                            <span className="block text-xs font-bold text-sauna-ink">{p.label}</span>
                                            <span className="block text-xs text-sauna-ink-muted">{p.desc}</span>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                    <Button type="button" variant="secondary" onClick={onClose} className="sm:min-w-28">
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        isLoading={saveMutation.isPending}
                        icon={<Save className="size-4" />}
                        className="sm:min-w-36"
                    >
                        {user ? 'Actualizar' : 'Crear Usuario'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
