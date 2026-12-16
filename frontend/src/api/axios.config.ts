// frontend/src/api/axios.config.ts
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';
import { queryClient } from './queryClient';

// En producción la API vive en el mismo dominio que el frontend. Usar una
// ruta relativa evita que un .env.local de XAMPP termine incrustando
// "localhost" en el paquete que se publica para celulares y otros equipos.
//
// El valor de reserva apunta a `api/`, que es la única API del sistema. Apuntaba
// al legacy `backend/public`, retirado hace tiempo: quien clonara el repositorio
// sin crear su `.env.local` acababa hablando con el sistema anterior y viendo
// diferencias de comportamiento imposibles de explicar leyendo este código.
export const apiBaseUrl = import.meta.env.DEV && import.meta.env.VITE_TENANCY_API_PORT
    ? window.location.protocol + '//' + window.location.hostname + ':' + import.meta.env.VITE_TENANCY_API_PORT
    : import.meta.env.PROD
    ? '/api/public'
    : import.meta.env.VITE_API_URL || 'http://localhost/sistema_s/api/public';

const api = axios.create({
    baseURL: apiBaseUrl,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10 segundos de timeout
});

// Interceptor para añadir el token JWT
api.interceptors.request.use((config) => {
    // Factiliza puede tardar más de 20 s. Laravel espera hasta 30 s.
    if (config.url?.split('?')[0] === '/clientes/consultar-dni') {
        config.timeout = 35_000;
    }
    const token = useAuthStore.getState().token;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        config.headers['X-Auth-Token'] = token; // Backup header for Apache/PHP environments that strip Authorization
    }
    return config;
});

// Interceptor para manejar errores globales (ej: 401)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (!error.response) {
            // Error de red (servidor caído, timeout, CORS)
            const message = import.meta.env.PROD
                ? 'No se pudo conectar con el servidor. Inténtalo nuevamente.'
                : 'No se pudo conectar con el servidor. Verifica que XAMPP esté iniciado.';
            return Promise.reject(new Error(message));
        }

        const current = useAuthStore.getState();
        // Una respuesta tardía no debe cerrar una sesión más reciente.
        if (error.response.status === 401 && current.token &&
            error.config?.headers?.Authorization === 'Bearer ' + current.token &&
            error.config.url !== '/auth/login') {
            if (error.response.data?.code === 'SESSION_REPLACED') {
                sessionStorage.setItem('sesion-reemplazada', '1');
            }
            current.logout();
            queryClient.clear();
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
