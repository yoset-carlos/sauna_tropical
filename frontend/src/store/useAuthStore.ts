// frontend/src/store/useAuthStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
    id: number;
    username: string;
    nombre_completo: string;
}

interface Role {
    id: number;
    nombre: string;
}

interface AuthState {
    user: User | null;
    roles: Role[] | null;
    token: string | null;
    currentRole: Role | null;
    setAuth: (user: User, roles: Role[], token: string) => void;
    setToken: (token: string) => void;
    setUser: (user: User) => void;
    setCurrentRole: (role: Role) => void;
    logout: () => void;
    isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            roles: null,
            token: null,
            currentRole: null,

            setAuth: (user, roles, token) => {
                set({ user, roles, token });
                if (roles.length === 1) {
                    set({ currentRole: roles[0] });
                }
            },

            setToken: (token) => set({ token }),

            setUser: (user) => set({ user }),

            setCurrentRole: (role) => set({ currentRole: role }),

            logout: () => set({ user: null, roles: null, token: null, currentRole: null }),

            isAuthenticated: () => !!get().token,
        }),
        {
            name: 'auth-storage',
        }
    )
);
