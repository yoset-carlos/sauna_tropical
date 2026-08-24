// frontend/src/components/staff/StaffEditModal.tsx
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, UserPlus, Camera, Save } from 'lucide-react';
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
        <Modal isOpen={true} onClose={onClose} size="lg">
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-sauna-green-soft rounded-card">
                            <UserPlus className="w-6 h-6 text-sauna-green" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-sauna-ink">
                                {user ? 'Editar Usuario' : 'Nuevo Usuario'}
                            </h2>
                            <p className="text-sm text-sauna-ink-secondary">
                                {user ? 'Actualizar información del personal' : 'Registrar nuevo miembro del equipo'}
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 hover:bg-sauna-control rounded-control transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label="Nombre Completo *"
                        value={formData.nombre_completo}
                        onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
                        required
                    />
                    <Input
                        label="Nombre de Usuario *"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        disabled={!!user}
                        required={!user}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <Input
                        label={user ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder={user ? 'Dejar vacío para no cambiar' : ''}
                        required={!user}
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-sauna-ink-secondary mb-2">
                        <Camera className="w-4 h-4 inline mr-1" />
                        URL de Foto de Perfil
                    </label>
                    <Input
                        type="url"
                        value={formData.foto_perfil}
                        onChange={(e) => setFormData({ ...formData, foto_perfil: e.target.value })}
                        placeholder="https://ejemplo.com/foto.jpg"
                    />
                    {formData.foto_perfil && (
                        <div className="mt-3 flex justify-center">
                            <img
                                src={formData.foto_perfil}
                                alt="Preview"
                                className="w-24 h-24 rounded-full object-cover border-2 border-sauna-green"
                                onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = 'none';
                                    toast.error('URL de imagen inválida');
                                }}
                            />
                        </div>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-sauna-ink-secondary mb-3">
                        Roles / Permisos
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {roles.map((role) => (
                            <label
                                key={role.id}
                                className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-all ${formData.roles.includes(role.id)
                                    ? 'border-sauna-green bg-sauna-green-soft'
                                    : 'border-sauna-border hover:border-sauna-green'
                                    }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={formData.roles.includes(role.id)}
                                    onChange={() => handleRoleToggle(role.id)}
                                    className="w-5 h-5 text-sauna-green rounded focus:ring-sauna-green"
                                />
                                <span className={`font-medium ${formData.roles.includes(role.id) ? 'text-sauna-green' : 'text-sauna-ink-secondary'}`}>
                                    {role.nombre}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="flex gap-3 pt-4 border-t">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        className="flex-1"
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        isLoading={saveMutation.isPending}
                        icon={<Save className="w-4 h-4" />}
                        className="flex-1"
                    >
                        {user ? 'Actualizar' : 'Crear Usuario'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
