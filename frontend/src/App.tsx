import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Router } from './Router';
import ErrorBoundary from './components/ErrorBoundary';

/**
 * Configuración de React Query.
 *
 * Antes era `new QueryClient()` a secas, con todos los valores por defecto. El
 * más costoso de ellos es `staleTime: 0`: marca cada consulta como caducada en
 * cuanto llega, así que **cualquier remontaje de un componente vuelve a pedir los
 * mismos datos**. Y el Header actualiza su reloj cada segundo, lo que provoca
 * remontajes constantes.
 *
 * Medido en el dashboard, en reposo y sin tocar nada: **32 peticiones por
 * minuto**, con `/dashboard/metrics` repitiéndose 13 veces y `/productos` 11.
 * Datos que no cambian de un segundo a otro.
 *
 * Lo que sí necesita frescura la pide explícitamente con `refetchInterval`
 * —temporizadores, caja, checkout—, y eso sigue funcionando igual: el intervalo
 * es independiente de `staleTime`. Y las mutaciones invalidan sus consultas con
 * `invalidateQueries`, que fuerza la recarga sin importar este valor.
 */
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // 30 s sin volver a pedir lo mismo. Los datos que cambian rápido
            // llevan su propio refetchInterval.
            staleTime: 30_000,

            // Volver a la pestaña no debería disparar una ráfaga de peticiones.
            refetchOnWindowFocus: false,

            // Con el servidor caído, tres reintentos por consulta multiplican la
            // espera antes de mostrar el error. Uno basta.
            retry: 1,
        },
    },
});

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Router />
        <Toaster position="top-right" />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
