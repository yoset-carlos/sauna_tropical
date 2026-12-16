import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Waves } from 'lucide-react';
import api from '../../api/axios.config';
import { identidadSaunaKey, useIdentidadSauna, type IdentidadSauna } from '../../hooks/useIdentidadSauna';
import { useAuthStore } from '../../store/useAuthStore';
import { Button, Input } from '../ui';
import { prepararLogo } from './prepararLogo';

export function IdentidadSettings() {
    const role = useAuthStore(state => state.currentRole?.nombre);
    const client = useQueryClient();
    const { data, isError, refetch } = useIdentidadSauna();
    const save = useMutation({
        mutationFn: async (form: FormData) => {
            const logo = form.get('logo');
            if (logo instanceof File) form.set('logo', await prepararLogo(logo));
            return (await api.postForm<IdentidadSauna>('/admin/identidad', form)).data;
        },
        onSuccess: async identity => {
            await client.cancelQueries({ queryKey: identidadSaunaKey });
            client.setQueryData(identidadSaunaKey, identity);
        },
    });
    if (!['ADMINISTRADOR', 'ADMIN'].includes(role?.toUpperCase() ?? '')) return null;
    if (!data) return isError
        ? <Button onClick={() => refetch()}>Reintentar cargar nombre y logo</Button>
        : <p role="status">Cargando identidad del negocio…</p>;

    const error = isAxiosError(save.error) ? save.error.response?.data : null;
    const message = isAxiosError(save.error)
        ? error?.errors?.logo?.[0] || error?.error?.message || error?.message
        : save.error?.message;
    return (
        <section className="rounded-xl border border-sauna-border bg-white p-5">
            <h2 className="text-lg font-bold text-sauna-ink">Identidad del negocio</h2>
            <p className="mb-4 text-sm text-sauna-ink-secondary">Se muestra en el menú lateral y al iniciar sesión. La razón social se mantiene independiente.</p>
            <form onChange={() => save.reset()} onSubmit={event => {
                event.preventDefault();
                const form = event.currentTarget;
                const values = new FormData(form);
                const logo = values.get('logo');
                if (logo instanceof File && !logo.size) values.delete('logo');
                save.mutate(values, { onSuccess: () => {
                    const file = form.querySelector<HTMLInputElement>('input[type=file]');
                    if (file) file.value = '';
                } });
            }}>
                <fieldset disabled={save.isPending} className="grid min-w-0 gap-4 sm:grid-cols-2">
                    <Input id="sauna-identidad-nombre" name="nombre" label="Nombre comercial"
                        defaultValue={data.nombre} required maxLength={100} pattern=".*\S.*" />
                    <div className="flex min-w-0 items-center gap-3">
                        {data.logo ? <img src={data.logo} alt="Logo actual" className="size-14 shrink-0 object-contain" />
                            : <Waves aria-hidden className="size-10 shrink-0 text-sauna-green" />}
                        <div className="min-w-0 flex-1">
                            <Input id="sauna-identidad-logo" name="logo" label="Logo del negocio" type="file"
                                accept="image/png,image/jpeg,image/webp" helperText="PNG, JPEG o WebP. Puedes elegir imágenes de más de 4 MB. Se optimizan antes de subirlas." />
                        </div>
                    </div>
                </fieldset>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Guardando…' : 'Guardar identidad'}</Button>
                    {save.isSuccess && <span role="status">Identidad guardada.</span>}
                    {save.isError && <span role="alert" className="text-sauna-danger">{message || 'No se pudo guardar la identidad.'}</span>}
                </div>
            </form>
        </section>
    );
}
