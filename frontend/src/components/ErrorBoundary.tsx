import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button, Card } from "./ui";

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            const errorMessage = typeof this.state.error === 'object' && this.state.error !== null
                ? (this.state.error as any).message || String(this.state.error)
                : String(this.state.error || "");

            const isChunkError = errorMessage.toLowerCase().includes("failed to fetch") ||
                errorMessage.toLowerCase().includes("dynamically imported module") ||
                errorMessage.toLowerCase().includes("loading chunk");

            return (
                <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6 text-center">
                    <Card className="max-w-md w-full p-8 border-red-100 shadow-xl space-y-6">
                        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                            <AlertCircle className="w-8 h-8" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-black text-stone-900 leading-tight">
                                {isChunkError ? "Nueva versión disponible" : "Ups, algo salió mal"}
                                <span className="ml-2 text-[10px] bg-stone-200 text-stone-500 px-1 rounded uppercase">v2.1</span>
                            </h2>
                            <p className="text-stone-500 font-medium">
                                {isChunkError
                                    ? "Hemos actualizado la aplicación. Para continuar, es necesario sincronizar con el servidor."
                                    : "La aplicación encontró un error inesperado al intentar renderizar esta parte."}
                            </p>
                        </div>

                        <div className="p-4 bg-stone-100 rounded-2xl text-left overflow-hidden">
                            <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Detalles del error:</p>
                            <p className="text-xs font-mono text-red-600 break-words">
                                {errorMessage || "Error desconocido"}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Button
                                variant="primary"
                                className="w-full bg-emerald-600 hover:bg-emerald-700 gap-2 shadow-lg shadow-emerald-100"
                                onClick={() => window.location.reload()}
                            >
                                <RefreshCw className="w-4 h-4" />
                                Recargar la aplicación
                            </Button>

                            <button
                                onClick={() => {
                                    // Nettoyage radical
                                    if ('serviceWorker' in navigator) {
                                        navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
                                    }
                                    // Reload with timestamp to bypass proxies/cdn
                                    window.location.href = window.location.origin + window.location.pathname + '?v=' + Date.now();
                                }}
                                className="w-full text-[10px] font-bold text-stone-400 hover:text-stone-600 transition-colors uppercase tracking-widest py-2"
                            >
                                ¿Sigue fallando? Forzar limpieza profunda
                            </button>
                        </div>
                    </Card>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
