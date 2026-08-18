// frontend/src/api/axios.config.ts
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost/sistema_s/backend/public',
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10 segundos de timeout
});

// Interceptor para añadir el token JWT
api.interceptors.request.use((config) => {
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
            return Promise.reject(new Error('No se pudo conectar con el servidor. Verifica que XAMPP esté iniciado.'));
        }

        if (error.response?.status === 401) {
            /*
             * Cierre de sesión cuando el token caduca o deja de valer.
             *
             * Antes esta línea era `localStorage.removeItem('auth-token')`, y esa
             * clave NO EXISTE: el store persiste bajo `auth-storage`. Resultado:
             * te mandaba al login pero la sesión seguía intacta en el navegador,
             * así que al entrar de nuevo `ProtectedRoute` veía un token, te dejaba
             * pasar, y la siguiente petición volvía a fallar. Un bucle del que
             * solo se salía borrando los datos del sitio a mano.
             *
             * `logout()` del store limpia la memoria Y el almacenamiento, porque
             * el middleware `persist` propaga el cambio. Se llama ANTES de
             * redirigir para que la recarga arranque ya sin sesión.
             */
            useAuthStore.getState().logout();
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
