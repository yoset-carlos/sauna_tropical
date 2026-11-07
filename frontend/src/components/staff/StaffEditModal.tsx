// frontend/src/components/staff/StaffEditModal.tsx
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { Button, Input, Modal } from '../ui';
import api from '../../api/axios.config';
import toast from 'react-hot-toast';

interface Props {
    user: any | null;
    roles: any[];
    onClose: () => void;
}

export function StaffEditModal({ user, roles, onClose }: Props) {
    const [formData, setFormData] = useState({
        username: '',
        nombre_completo: '',
        password: '',
        foto_perfil: '',
        roles: [] as number[]
    });
    const queryClient = useQueryClient();

    useEffect(() => {
        if (user) {
            setFormData({
                username: user.username || '',
                nombre_completo: user.nombre_completo || '',
                password: '',
                foto_perfil: user.foto_perfil || '',
                roles: user.role_ids ? user.role_ids.split(',').map(Number) : []
            });
        }
    }, [user]);

    const saveMutation = useMutation({
        mutationFn: (data: any) => {
            if (user) {
                return api.post(`/admin/users/update?id=${user.id}`, data);
            } else {
                return api.post('/admin/users', data);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success(user ? 'Usuario actualizado' : 'Usuario creado');
            onClose();
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.error?.message || 'Error al guardar');
        }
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
        setFormData(prev => ({
            ...prev,
            roles: prev.roles.includes(roleId)
                ? prev.roles.filter(r => r !== roleId)
                : [...prev.roles, roleId]
        }));
    };

    return (
        <Modal isOpen={true} onClose={onClose} size="lg" title={user ? 'Editar usuario' : 'Nuevo usuario'}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <p className="text-sm text-sauna-ink-secondary">
                    {user ? 'Actualiza la información y permisos del personal.' : 'Registra un nuevo miembro del equipo.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <p className="mb-2 text-sm font-semibold text-sauna-ink-secondary">
                        Roles / Permisos
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {roles.map((role) => (
                            <label
                                key={role.id}
                                className={`flex cursor-pointer items-center gap-3 rounded-[10px] border p-3 ${formData.roles.includes(role.id)
 ? 'border-sauna-green bg-sauna-green-soft'
 : 'border-sauna-border bg-sauna-control'
 }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={formData.roles.includes(role.id)}
                                    onChange={() => handleRoleToggle(role.id)}
                                    className="size-5 rounded text-sauna-green focus:ring-sauna-green sm:size-4"
                                />
                                <span className={`font-medium ${formData.roles.includes(role.id) ? 'text-sauna-green' : 'text-sauna-ink-secondary'}`}>
                                    {role.nombre}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-sauna-border pt-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        className="sm:min-w-28"
                    >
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
