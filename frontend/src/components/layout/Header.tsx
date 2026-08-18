// frontend/src/components/layout/Header.tsx
import { useState, useEffect, useRef } from 'react';
import { Bell, User, Clock, ChevronDown, LogOut, Settings, PackageX, Menu } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios.config';
import { NavLink, useNavigate } from 'react-router-dom';
import TextType from '../ui/TextType';

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
    const { user, currentRole, logout } = useAuthStore();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const navigate = useNavigate();


    // Refs for click outside
    const notifRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);

    // Fetch low stock products
    const { data: lowStockProducts } = useQuery({
        queryKey: ['low-stock-alerts'],
        queryFn: async () => {
            const res = await api.get('/productos');
            const data = res.data.data;
            if (!Array.isArray(data)) return [];
            return data.filter((p: any) => p.stock <= p.stock_minimo);
        },
        refetchInterval: 60000
    });

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setIsNotifOpen(false);
            }
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('es-PE', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="h-16 md:h-24 flex items-center justify-between gap-2 px-4 md:px-8 sticky top-0 z-10 transition-all duration-300 bg-white/60 backdrop-blur-xl border-b border-white/60 print:hidden">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                {/* Abre la sidebar como drawer por debajo de lg */}
                <button
                    onClick={onMenuClick}
                    className="lg:hidden shrink-0 p-2 -ml-1 rounded-xl text-slate-600 transition-colors hover:bg-white hover:text-emerald-600"
                    aria-label="Abrir menú"
                >
                    <Menu className="w-6 h-6" />
                </button>

                <div className="flex items-center gap-2 sm:gap-4 group cursor-pointer min-w-0" onClick={() => navigate('/dashboard')}>
                    <div className="relative shrink-0">
                        <div className="absolute inset-0 rounded-full blur-lg opacity-40 bg-gradient-to-r from-emerald-500 to-teal-500"></div>
                        <img
                            src="/logo-tropical.png?v=1"
                            alt="Logo Tropical"
                            className="relative h-9 md:h-14 object-contain transition-transform duration-500 group-hover:rotate-12"
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "https://cdn-icons-png.flaticon.com/512/4336/4336828.png";
                            }}
                        />
                    </div>

                    <div className="hidden sm:flex flex-col justify-center min-w-0">
                        <TextType
                            as="h1"
                            text="SAUNA TROPICAL"
                            typingSpeed={75}
                            loop={false}
                            showCursor
                            cursorCharacter="|"
                            cursorClassName="text-emerald-600"
                            className="text-xl md:text-2xl font-display font-black tracking-tighter leading-none text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600"
                        />
                        <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-slate-400">
                            Premium Wellness
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-3 md:gap-6 shrink-0">
                {/* Reloj en tiempo real */}
                <div className="hidden md:flex items-center gap-3 px-5 py-2.5 rounded-full border transition-all bg-white/80 border-white/60 shadow-sm">
                    <Clock className="w-4 h-4 text-emerald-500" />
                    <span className="font-mono text-base font-bold text-slate-700">
                        {formatTime(currentTime)}
                    </span>
                </div>

                {/* Notificaciones */}
                <div className="relative" ref={notifRef}>
                    <button
                        onClick={() => setIsNotifOpen(!isNotifOpen)}
                        className="p-3 rounded-full relative transition-all duration-300 text-slate-500 hover:bg-white hover:text-emerald-600 hover:shadow-lg hover:shadow-emerald-500/10"
                    >
                        <Bell className="w-5 h-5" />
                        {lowStockProducts && lowStockProducts.length > 0 && (
                            <>
                                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-ping" />
                                <span className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-pink-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                                    {lowStockProducts.length}
                                </span>
                            </>
                        )}
                    </button>

                    {isNotifOpen && (
                        <div className="fixed left-4 right-4 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:w-96 mt-2 sm:mt-4 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300 border bg-white/90 backdrop-blur-xl border-white/60 shadow-emerald-500/10">
                            <div className="px-6 py-5 border-b border-emerald-50 bg-gradient-to-r from-emerald-50/50 to-transparent">
                                <h2 className="text-base font-bold text-emerald-900">Alertas de Stock</h2>
                            </div>
                            <div className="max-h-80 overflow-y-auto p-2">
                                {lowStockProducts && lowStockProducts.length > 0 ? (
                                    lowStockProducts.map((p: any) => (
                                        <div key={p.id} onClick={() => { navigate('/productos'); setIsNotifOpen(false); }} className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer flex gap-3">
                                            <div className="p-3 bg-red-100 rounded-lg text-red-500"><PackageX size={18} /></div>
                                            <div>
                                                <p className="font-bold text-slate-800 text-sm">{p.nombre}</p>
                                                <p className="text-xs text-red-500 font-semibold">{p.stock} unidad(es) restante(s)</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-8 text-center text-slate-400 text-sm">Sin notificaciones</div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Usuario */}
                <div className="relative" ref={profileRef}>
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-3 pl-2 pr-2 py-1.5 rounded-full border transition-all duration-300 border-white/40 bg-white/50 hover:bg-white hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/5"
                    >
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-lg bg-gradient-to-r from-emerald-500 to-teal-500">
                            <User className="w-5 h-5" />
                        </div>
                        <div className="text-right hidden sm:block pr-2">
                            <p className="text-sm font-bold leading-none text-slate-700">
                                {user?.nombre_completo?.split(' ')[0] || 'Usuario'}
                            </p>
                            <p className="text-[10px] font-bold uppercase tracking-wider mt-0.5 text-emerald-500">
                                {currentRole?.nombre || 'Role'}
                            </p>
                        </div>
                        <ChevronDown className="w-4 h-4 mr-2 text-slate-400" />
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 mt-2 sm:mt-4 w-56 max-w-[calc(100vw-2rem)] rounded-3xl shadow-2xl py-2 animate-in fade-in zoom-in-95 duration-300 overflow-hidden border bg-white/90 backdrop-blur-xl border-white/60 shadow-emerald-500/10">
                            {currentRole?.nombre === 'ADMIN' && (
                                <NavLink
                                    to="/admin/configuracion"
                                    onClick={() => setIsProfileOpen(false)}
                                    className="w-full text-left px-6 py-3 text-sm flex items-center gap-3 transition-colors text-slate-600 hover:bg-emerald-50 hover:text-emerald-600"
                                >
                                    <Settings className="w-4 h-4" />
                                    Configuración
                                </NavLink>
                            )}

                            <button
                                onClick={handleLogout}
                                className="w-full text-left px-6 py-3 text-sm flex items-center gap-3 transition-colors text-red-500 hover:bg-red-50"
                            >
                                <LogOut className="w-4 h-4" />
                                Cerrar Sesión
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
