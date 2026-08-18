# 🚀 GUÍA DE DESARROLLO - ORDEN DE IMPLEMENTACIÓN
## Sistema de Gestión Sauna Tropical v2.0

---

# ÍNDICE

1. [Resumen de Fases](#1-resumen-de-fases)
2. [Fase 0: Preparación del Entorno](#2-fase-0-preparación-del-entorno)
3. [Fase 1: Fundamentos](#3-fase-1-fundamentos)
4. [Fase 2: Autenticación](#4-fase-2-autenticación)
5. [Fase 3: Módulo Clientes](#5-fase-3-módulo-clientes)
6. [Fase 4: Módulo Ingresos (Core)](#6-fase-4-módulo-ingresos-core)
7. [Fase 5: Módulo Productos](#7-fase-5-módulo-productos)
8. [Fase 6: Cierre de Cuenta](#8-fase-6-cierre-de-cuenta)
9. [Fase 7: Módulo Caja](#9-fase-7-módulo-caja)
10. [Fase 8: Módulo Reservas](#10-fase-8-módulo-reservas)
11. [Fase 9: Timer de Servicios](#11-fase-9-timer-de-servicios)
12. [Fase 10: Pérdidas y Penalidades](#12-fase-10-pérdidas-y-penalidades)
13. [Fase 11: Reportes](#13-fase-11-reportes)
14. [Fase 12: Configuración y Admin](#14-fase-12-configuración-y-admin)
15. [Fase 13: Pulido y Deploy](#15-fase-13-pulido-y-deploy)
16. [Checklist por Fase](#16-checklist-por-fase)
17. [Dependencias entre Módulos](#17-dependencias-entre-módulos)

---

# 1. RESUMEN DE FASES

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        ORDEN DE DESARROLLO                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  SEMANA 1        SEMANA 2-3       SEMANA 4-5       SEMANA 6-7              │
│  ┌─────────┐     ┌─────────┐      ┌─────────┐      ┌─────────┐             │
│  │ FASE 0  │────▶│ FASE 1  │─────▶│ FASE 2  │─────▶│ FASE 3  │             │
│  │Preparar │     │Fundament│      │  Auth   │      │Clientes │             │
│  └─────────┘     └─────────┘      └─────────┘      └─────────┘             │
│                                                          │                  │
│  ┌───────────────────────────────────────────────────────┘                  │
│  │                                                                          │
│  ▼                                                                          │
│  SEMANA 7-9      SEMANA 9-10      SEMANA 10-11     SEMANA 11-12            │
│  ┌─────────┐     ┌─────────┐      ┌─────────┐      ┌─────────┐             │
│  │ FASE 4  │────▶│ FASE 5  │─────▶│ FASE 6  │─────▶│ FASE 7  │             │
│  │Ingresos │     │Productos│      │ Cierre  │      │  Caja   │             │
│  └─────────┘     └─────────┘      └─────────┘      └─────────┘             │
│                                                          │                  │
│  ┌───────────────────────────────────────────────────────┘                  │
│  │                                                                          │
│  ▼                                                                          │
│  SEMANA 12-13    SEMANA 13        SEMANA 14        SEMANA 14-15            │
│  ┌─────────┐     ┌─────────┐      ┌─────────┐      ┌─────────┐             │
│  │ FASE 8  │────▶│ FASE 9  │─────▶│FASE 10  │─────▶│FASE 11  │             │
│  │Reservas │     │  Timer  │      │Pérdidas │      │Reportes │             │
│  └─────────┘     └─────────┘      └─────────┘      └─────────┘             │
│                                                          │                  │
│  ┌───────────────────────────────────────────────────────┘                  │
│  │                                                                          │
│  ▼                                                                          │
│  SEMANA 15-16    SEMANA 16-17                                               │
│  ┌─────────┐     ┌─────────┐                                                │
│  │FASE 12  │────▶│FASE 13  │ ──────▶ 🎉 LANZAMIENTO                        │
│  │ Config  │     │ Deploy  │                                                │
│  └─────────┘     └─────────┘                                                │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Tabla Resumen

| Fase | Nombre | Duración | Dependencias | Prioridad |
|------|--------|----------|--------------|-----------|
| 0 | Preparación Entorno | 3-4 días | Ninguna | 🔴 Crítica |
| 1 | Fundamentos | 4-5 días | Fase 0 | 🔴 Crítica |
| 2 | Autenticación | 4-5 días | Fase 1 | 🔴 Crítica |
| 3 | Clientes | 3-4 días | Fase 2 | 🔴 Crítica |
| 4 | Ingresos Core | 7-8 días | Fase 3 | 🔴 Crítica |
| 5 | Productos | 3-4 días | Fase 2 | 🟡 Alta |
| 6 | Cierre Cuenta | 4-5 días | Fase 4, 5 | 🔴 Crítica |
| 7 | Caja | 4-5 días | Fase 6 | 🔴 Crítica |
| 8 | Reservas | 6-7 días | Fase 3 | 🟡 Alta |
| 9 | Timer Servicios | 4-5 días | Fase 4, 5 | 🟡 Alta |
| 10 | Pérdidas | 2-3 días | Fase 4 | 🟢 Media |
| 11 | Reportes | 4-5 días | Fase 7 | 🟢 Media |
| 12 | Configuración | 3-4 días | Fase 2 | 🟢 Media |
| 13 | Pulido y Deploy | 5-7 días | Todas | 🔴 Crítica |

**Total estimado: 14-17 semanas**

---

# 2. FASE 0: PREPARACIÓN DEL ENTORNO

## Duración: 3-4 días

## Objetivo
Tener el entorno de desarrollo listo para comenzar a codificar.

## Tareas

### 0.1 Configurar Repositorio Git (Día 1)

```bash
# Crear repositorio
mkdir sauna-tropical
cd sauna-tropical

# Inicializar Git
git init

# Crear estructura de carpetas
mkdir -p frontend backend database docs

# Crear .gitignore
cat > .gitignore << 'EOF'
# Dependencies
node_modules/
vendor/

# Environment
.env
.env.local

# Build
dist/
build/

# IDE
.idea/
.vscode/
*.swp

# Logs
*.log
logs/

# OS
.DS_Store
Thumbs.db
EOF

# Primer commit
git add .
git commit -m "Initial commit: project structure"

# Crear branches
git checkout -b develop
git checkout -b feature/setup
```

### 0.2 Configurar Backend PHP (Día 1-2)

```bash
cd backend

# Crear estructura
mkdir -p public src/{Controllers,Models,Middleware,Services,Utils} config routes storage/{logs,backups} tests

# Inicializar Composer
cat > composer.json << 'EOF'
{
    "name": "sauna-tropical/api",
    "description": "API REST para Sistema de Gestión Sauna Tropical",
    "type": "project",
    "require": {
        "php": ">=8.1",
        "firebase/php-jwt": "^6.0",
        "vlucas/phpdotenv": "^5.5"
    },
    "require-dev": {
        "phpunit/phpunit": "^10.0"
    },
    "autoload": {
        "psr-4": {
            "App\\": "src/"
        }
    }
}
EOF

composer install

# Crear .env.example
cat > .env.example << 'EOF'
APP_ENV=development
APP_DEBUG=true
APP_URL=http://localhost:8000

DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=sauna_tropical
DB_USERNAME=root
DB_PASSWORD=

JWT_SECRET=your-256-bit-secret-key-here
JWT_ALGORITHM=HS256
JWT_ACCESS_TTL=900
JWT_REFRESH_TTL=604800

FACTILIZA_API_KEY=your-api-key
FACTILIZA_API_URL=https://api.factiliza.com/v1
EOF

cp .env.example .env
```

### 0.3 Configurar Frontend React (Día 2)

```bash
cd ../frontend

# Crear proyecto con Vite
npm create vite@latest . -- --template react-ts

# Instalar dependencias
npm install

# Instalar dependencias adicionales
npm install \
  react-router-dom \
  @tanstack/react-query \
  zustand \
  axios \
  react-hook-form \
  @hookform/resolvers \
  zod \
  date-fns \
  recharts \
  lucide-react \
  react-hot-toast \
  clsx \
  tailwind-merge

# Instalar TailwindCSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# Configurar tailwind.config.js
cat > tailwind.config.js << 'EOF'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
      },
      fontFamily: {
        display: ['Plus Jakarta Sans', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
EOF

# Actualizar src/index.css
cat > src/index.css << 'EOF'
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;
EOF
```

### 0.4 Crear Base de Datos (Día 3)

```bash
cd ../database

# Crear script de creación
cat > 01_create_database.sql << 'EOF'
-- Crear base de datos
CREATE DATABASE IF NOT EXISTS sauna_tropical
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE sauna_tropical;
EOF

# Copiar scripts de tablas de la documentación técnica
# (Ver sección 5 de DOCUMENTACION_TECNICA_COMPLETA)

# Ejecutar scripts
mysql -u root -p < 01_create_database.sql
mysql -u root -p sauna_tropical < 02_create_tables.sql
mysql -u root -p sauna_tropical < 03_seed_data.sql
```

### 0.5 Configurar Herramientas de Desarrollo (Día 3-4)

```bash
# Instalar extensiones VS Code recomendadas
# - ESLint
# - Prettier
# - Tailwind CSS IntelliSense
# - Thunder Client (o Postman)
# - PHP Intelephense

# Crear configuración ESLint
cd ../frontend
cat > .eslintrc.cjs << 'EOF'
module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
  },
}
EOF

# Crear configuración Prettier
cat > .prettierrc << 'EOF'
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "tabWidth": 2,
  "printWidth": 100
}
EOF
```

## Entregables Fase 0

- [ ] Repositorio Git inicializado con branches
- [ ] Backend PHP con Composer configurado
- [ ] Frontend React + Vite + TypeScript funcionando
- [ ] TailwindCSS configurado con tema personalizado
- [ ] Base de datos creada con tablas iniciales
- [ ] Archivo .env configurado
- [ ] Herramientas de desarrollo instaladas

---

# 3. FASE 1: FUNDAMENTOS

## Duración: 4-5 días

## Objetivo
Crear la base del proyecto: componentes UI, configuración de API, layout principal.

## Tareas

### 1.1 Crear Componentes UI Base (Día 1-2)

```
src/components/ui/
├── Button.tsx
├── Input.tsx
├── Select.tsx
├── Modal.tsx
├── Card.tsx
├── Badge.tsx
├── Toast.tsx
├── Skeleton.tsx
├── Spinner.tsx
└── index.ts
```

**Button.tsx - Ejemplo:**

```typescript
// src/components/ui/Button.tsx
import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { Spinner } from './Spinner';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, icon, children, disabled, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed';
    
    const variants = {
      primary: 'bg-gradient-to-r from-emerald-500 to-green-500 text-white hover:shadow-lg hover:shadow-emerald-500/30',
      secondary: 'bg-stone-100 text-stone-700 hover:bg-stone-200',
      danger: 'bg-red-500 text-white hover:bg-red-600',
      ghost: 'text-stone-600 hover:bg-stone-100',
    };
    
    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-4 py-2.5 text-sm gap-2',
      lg: 'px-6 py-3 text-base gap-2',
    };

    return (
      <button
        ref={ref}
        className={clsx(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? <Spinner size="sm" /> : icon}
        {children}
      </button>
    );
  }
);
```

### 1.2 Configurar Axios y API Base (Día 2)

```typescript
// src/api/axios.config.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expirado, intentar refresh
      // ... lógica de refresh
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

### 1.3 Configurar React Query (Día 2-3)

```typescript
// src/main.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);
```

### 1.4 Crear Layout Principal (Día 3-4)

```typescript
// src/components/layout/MainLayout.tsx
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

export function MainLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-100 via-stone-50 to-emerald-50/30">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
```

### 1.5 Configurar Router (Día 4)

```typescript
// src/Router.tsx
import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { AuthLayout } from './components/layout/AuthLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Pages
import { Login } from './pages/auth/Login';
import { Dashboard } from './pages/dashboard/Dashboard';
// ... más imports

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <AuthLayout><Login /></AuthLayout>,
  },
  {
    path: '/',
    element: <ProtectedRoute><MainLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'ingresos', element: <IngresosLista /> },
      { path: 'ingresos/nuevo', element: <IngresoNuevo /> },
      { path: 'ingresos/:id', element: <IngresoDetalle /> },
      // ... más rutas
    ],
  },
]);
```

### 1.6 Crear Backend Entry Point (Día 4-5)

```php
// backend/public/index.php
<?php
require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;

// Cargar variables de entorno
$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

// Headers CORS
header('Access-Control-Allow-Origin: ' . $_ENV['FRONTEND_URL']);
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Router simple
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

// Cargar rutas
require_once __DIR__ . '/../routes/api.php';
```

## Entregables Fase 1

- [ ] Componentes UI base creados y funcionando
- [ ] Axios configurado con interceptors
- [ ] React Query configurado
- [ ] Layout principal (Header, Sidebar, BottomNav)
- [ ] Router configurado con rutas protegidas
- [ ] Backend con entry point funcionando
- [ ] CORS configurado correctamente

---

# 4. FASE 2: AUTENTICACIÓN

## Duración: 4-5 días

## Objetivo
Sistema de login completo con JWT y múltiples roles.

## Tareas

### 2.1 Backend: Endpoints de Auth (Día 1-2)

```php
// backend/src/Controllers/AuthController.php
<?php
namespace App\Controllers;

use App\Services\AuthService;
use App\Utils\Response;

class AuthController
{
    private AuthService $authService;

    public function __construct()
    {
        $this->authService = new AuthService();
    }

    public function login(): void
    {
        $data = json_decode(file_get_contents('php://input'), true);
        
        try {
            $result = $this->authService->login(
                $data['username'] ?? '',
                $data['password'] ?? ''
            );
            
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 401);
        }
    }

    public function selectRole(): void
    {
        $data = json_decode(file_get_contents('php://input'), true);
        $userId = $this->getAuthenticatedUserId();
        
        try {
            $result = $this->authService->selectRole($userId, $data['rol_id']);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }
}
```

### 2.2 Backend: JWT Service (Día 2)

```php
// backend/src/Utils/JWT.php
<?php
namespace App\Utils;

use Firebase\JWT\JWT as FirebaseJWT;
use Firebase\JWT\Key;

class JWT
{
    private static string $secret;
    private static string $algorithm = 'HS256';

    public static function init(): void
    {
        self::$secret = $_ENV['JWT_SECRET'];
    }

    public static function generate(array $payload, int $ttl = 900): string
    {
        $issuedAt = time();
        $expire = $issuedAt + $ttl;

        $token = [
            'iat' => $issuedAt,
            'exp' => $expire,
            'iss' => 'sauna-tropical-api',
            'data' => $payload,
        ];

        return FirebaseJWT::encode($token, self::$secret, self::$algorithm);
    }

    public static function validate(string $token): ?array
    {
        try {
            $decoded = FirebaseJWT::decode($token, new Key(self::$secret, self::$algorithm));
            return (array) $decoded->data;
        } catch (\Exception $e) {
            return null;
        }
    }
}
```

### 2.3 Frontend: Auth Store (Día 3)

```typescript
// src/store/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../api/axios.config';

interface User {
  id: number;
  username: string;
  nombre_completo: string;
}

interface Rol {
  id: number;
  nombre: string;
  permisos: string[];
}

interface AuthState {
  user: User | null;
  rol: Rol | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  requiresRoleSelection: boolean;
  availableRoles: Rol[];
  
  login: (username: string, password: string) => Promise<void>;
  selectRole: (rolId: number) => Promise<void>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      rol: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      requiresRoleSelection: false,
      availableRoles: [],

      login: async (username, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post('/auth/login', { username, password });
          
          if (data.data.requires_role_selection) {
            set({
              user: data.data.user,
              token: data.data.access_token,
              requiresRoleSelection: true,
              availableRoles: data.data.roles,
              isLoading: false,
            });
          } else {
            set({
              user: data.data.user,
              rol: data.data.rol,
              token: data.data.access_token,
              isAuthenticated: true,
              requiresRoleSelection: false,
              isLoading: false,
            });
          }
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      selectRole: async (rolId) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post('/auth/select-role', { rol_id: rolId });
          set({
            rol: data.data.rol,
            token: data.data.access_token,
            isAuthenticated: true,
            requiresRoleSelection: false,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          rol: null,
          token: null,
          isAuthenticated: false,
          requiresRoleSelection: false,
          availableRoles: [],
        });
      },

      hasPermission: (permission) => {
        const { rol } = get();
        if (!rol) return false;
        if (rol.permisos.includes('*')) return true;
        return rol.permisos.includes(permission);
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        rol: state.rol,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
```

### 2.4 Frontend: Página de Login (Día 3-4)

```typescript
// src/pages/auth/Login.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../../store/authStore';
import { Button, Input } from '../../components/ui';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  username: z.string().min(1, 'Usuario requerido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function Login() {
  const navigate = useNavigate();
  const { login, isLoading, requiresRoleSelection } = useAuthStore();
  
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      await login(data.username, data.password);
      
      if (!requiresRoleSelection) {
        toast.success('¡Bienvenido!');
        navigate('/dashboard');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Error al iniciar sesión');
    }
  };

  if (requiresRoleSelection) {
    return <SeleccionarRol />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-stone-100 via-stone-50 to-emerald-50">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🌴</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-800">Sauna Tropical</h1>
          <p className="text-stone-500">Ingresa tus credenciales</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Usuario"
            {...register('username')}
            error={errors.username?.message}
            placeholder="Ej: maria.garcia"
          />
          
          <Input
            label="Contraseña"
            type="password"
            {...register('password')}
            error={errors.password?.message}
          />

          <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
            Ingresar
          </Button>
        </form>
      </div>
    </div>
  );
}
```

### 2.5 Backend: Middleware de Auth (Día 4-5)

```php
// backend/src/Middleware/AuthMiddleware.php
<?php
namespace App\Middleware;

use App\Utils\JWT;
use App\Utils\Response;

class AuthMiddleware
{
    public static function handle(?array $requiredPermissions = null): ?array
    {
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? '';

        if (!str_starts_with($authHeader, 'Bearer ')) {
            Response::error('Token no proporcionado', 401);
            return null;
        }

        $token = substr($authHeader, 7);
        $payload = JWT::validate($token);

        if (!$payload) {
            Response::error('Token inválido o expirado', 401);
            return null;
        }

        // Verificar permisos si se especifican
        if ($requiredPermissions) {
            $userPermissions = $payload['permisos'] ?? [];
            
            if (!in_array('*', $userPermissions)) {
                foreach ($requiredPermissions as $permission) {
                    if (!in_array($permission, $userPermissions)) {
                        Response::error('No tienes permiso para esta acción', 403);
                        return null;
                    }
                }
            }
        }

        return $payload;
    }
}
```

## Entregables Fase 2

- [ ] Endpoints de auth funcionando (login, select-role, refresh, logout)
- [ ] JWT generación y validación
- [ ] Middleware de autenticación
- [ ] Store de auth en frontend
- [ ] Página de login
- [ ] Página de selección de rol
- [ ] Rutas protegidas
- [ ] Manejo de permisos

---

# 5. FASE 3: MÓDULO CLIENTES

## Duración: 3-4 días

## Objetivo
CRUD de clientes con búsqueda por DNI (local + API Factiliza).

## Tareas

### 3.1 Backend: API Clientes (Día 1-2)

```php
// Endpoints:
GET    /clientes/buscar?q={dni|nombre}  // Buscar
POST   /clientes                         // Crear
GET    /clientes/{id}                    // Obtener
PUT    /clientes/{id}                    // Actualizar
```

### 3.2 Backend: Integración Factiliza (Día 2)

```php
// backend/src/Services/FactilizaService.php
<?php
namespace App\Services;

class FactilizaService
{
    private string $apiKey;
    private string $apiUrl;

    public function __construct()
    {
        $this->apiKey = $_ENV['FACTILIZA_API_KEY'];
        $this->apiUrl = $_ENV['FACTILIZA_API_URL'];
    }

    public function buscarPorDNI(string $dni): ?array
    {
        $curl = curl_init();
        
        curl_setopt_array($curl, [
            CURLOPT_URL => "{$this->apiUrl}/dni/{$dni}",
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => [
                "Authorization: Bearer {$this->apiKey}",
                "Content-Type: application/json"
            ],
        ]);

        $response = curl_exec($curl);
        $httpCode = curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);

        if ($httpCode !== 200) {
            return null;
        }

        $data = json_decode($response, true);
        
        return [
            'dni' => $data['dni'],
            'nombre_completo' => $data['nombre_completo'],
            'direccion' => $data['direccion'] ?? null,
        ];
    }
}
```

### 3.3 Frontend: Hook y Componente (Día 3-4)

```typescript
// src/hooks/useClientes.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios.config';

export function useBuscarCliente(query: string) {
  return useQuery({
    queryKey: ['clientes', 'buscar', query],
    queryFn: async () => {
      if (!query || query.length < 3) return null;
      const { data } = await api.get(`/clientes/buscar`, { params: { q: query } });
      return data.data;
    },
    enabled: query.length >= 3,
  });
}
```

```typescript
// src/components/forms/BuscarCliente.tsx
// Componente reutilizable para buscar cliente por DNI
```

## Entregables Fase 3

- [ ] CRUD de clientes en backend
- [ ] Integración con API Factiliza
- [ ] Hook useBuscarCliente
- [ ] Componente BuscarCliente reutilizable
- [ ] Formulario de nuevo cliente

---

# 6. FASE 4: MÓDULO INGRESOS (CORE)

## Duración: 7-8 días

## Objetivo
Funcionalidad principal: registrar ingresos, gestionar consumos, ver cuentas activas.

## Tareas por Día

| Día | Tarea |
|-----|-------|
| 1-2 | Backend: API completa de ingresos |
| 3 | Dashboard: widget cuentas activas |
| 4-5 | Wizard nuevo ingreso (3 pasos) |
| 6 | Detalle de cuenta |
| 7 | Gestión de consumos (agregar/quitar) |
| 8 | Gestión de personas y alquileres |

## Endpoints a Implementar

```
GET    /ingresos/activos
POST   /ingresos
GET    /ingresos/{id}
PATCH  /ingresos/{id}/personas
POST   /ingresos/{id}/consumos
DELETE /ingresos/{id}/consumos/{consumoId}
PATCH  /ingresos/{id}/consumos/{consumoId}/devolver
```

## Entregables Fase 4

- [ ] API completa de ingresos
- [ ] Dashboard con cuentas activas
- [ ] Wizard de nuevo ingreso (3 pasos)
- [ ] Detalle de cuenta
- [ ] Agregar/eliminar consumos
- [ ] Agregar/modificar personas
- [ ] Devolver alquileres

---

# 7. FASE 5: MÓDULO PRODUCTOS

## Duración: 3-4 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1 | Backend: CRUD productos |
| 2 | Frontend: Lista de productos |
| 3 | Control de stock y alertas |
| 4 | Gestión de categorías |

## Entregables Fase 5

- [ ] CRUD de productos
- [ ] Lista con búsqueda y filtros
- [ ] Alertas de stock bajo
- [ ] Gestión de categorías

---

# 8. FASE 6: CIERRE DE CUENTA

## Duración: 4-5 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1-2 | Modal de cierre con validaciones |
| 3 | Pagos mixtos (Efectivo + Yape) |
| 4 | Generación de boleta |
| 5 | Impresión de boleta |

## Validaciones a Implementar

```typescript
// Antes de cerrar:
1. Verificar que no hay alquileres EN_USO
2. Verificar llaves devueltas
3. Si faltan llaves → agregar penalidad
4. Validar que pago == total
5. Verificar caja abierta
```

## Entregables Fase 6

- [ ] Modal de cierre completo
- [ ] Validación de alquileres pendientes
- [ ] Verificación de llaves
- [ ] Pagos mixtos
- [ ] Generación de boleta
- [ ] Impresión térmica (80mm)

---

# 9. FASE 7: MÓDULO CAJA

## Duración: 4-5 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1 | Backend: API de caja |
| 2 | Apertura de caja |
| 3 | Panel de caja con movimientos |
| 4 | Registro de egresos |
| 5 | Cierre con cuadre |

## Entregables Fase 7

- [ ] Apertura de caja con monto inicial
- [ ] Lista de movimientos del turno
- [ ] Registro de egresos por categoría
- [ ] Cierre con verificación de cuadre
- [ ] Historial de sesiones

---

# 10. FASE 8: MÓDULO RESERVAS

## Duración: 6-7 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1-2 | Backend: API de reservas |
| 3 | Lista de reservas del día |
| 4-5 | Calendario visual |
| 6 | Nueva reserva con disponibilidad |
| 7 | Vincular reserva con ingreso |

## Entregables Fase 8

- [ ] CRUD de reservas
- [ ] Lista del día
- [ ] Calendario visual por recurso
- [ ] Verificación de disponibilidad
- [ ] Adelantos opcionales
- [ ] Vinculación con ingreso

---

# 11. FASE 9: TIMER DE SERVICIOS

## Duración: 4-5 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1 | Backend: tabla servicios_activos |
| 2 | Hook useTimer |
| 3 | Componente Timer visual |
| 4 | Alertas y notificaciones |
| 5 | Extensiones de tiempo |

## Entregables Fase 9

- [ ] Control de tiempo en servidor
- [ ] Timer visual con countdown
- [ ] Colores por estado
- [ ] Alertas a 10, 5 y 0 minutos
- [ ] Sonido de alerta
- [ ] Extensiones (+30min, +1h, +1h30)

---

# 12. FASE 10: PÉRDIDAS Y PENALIDADES

## Duración: 2-3 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1 | Backend: API pérdidas |
| 2 | Modal solicitud pérdida |
| 3 | Panel admin aprobación |

## Entregables Fase 10

- [ ] Solicitar pérdida de alquiler
- [ ] Lista de solicitudes pendientes
- [ ] Aprobación con monto variable
- [ ] Registro en auditoría

---

# 13. FASE 11: REPORTES

## Duración: 4-5 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1 | Backend: consultas SQL |
| 2 | Reporte de ventas |
| 3 | Reporte de productos |
| 4 | Reporte de caja |
| 5 | Exportar PDF/Excel |

## Entregables Fase 11

- [ ] Reporte ventas con gráficos
- [ ] Reporte productos más vendidos
- [ ] Reporte caja por turno
- [ ] Exportar a PDF
- [ ] Exportar a Excel

---

# 14. FASE 12: CONFIGURACIÓN Y ADMIN

## Duración: 3-4 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1 | CRUD usuarios |
| 2 | Gestión de roles |
| 3 | Configuración del sistema |
| 4 | Vista de auditoría |

## Entregables Fase 12

- [ ] Crear/editar usuarios
- [ ] Asignar roles
- [ ] Configurar tarifas
- [ ] Ver historial de auditoría

---

# 15. FASE 13: PULIDO Y DEPLOY

## Duración: 5-7 días

## Tareas

| Día | Tarea |
|-----|-------|
| 1-2 | Responsivo móvil/tablet |
| 3 | Optimización performance |
| 4 | Testing E2E |
| 5 | Documentación usuario |
| 6 | Configurar servidor producción |
| 7 | Deploy y verificación |

## Entregables Fase 13

- [ ] App responsiva 100%
- [ ] Lazy loading implementado
- [ ] Tests E2E pasando
- [ ] Manual de usuario
- [ ] Sistema en producción
- [ ] Capacitación realizada

---

# 16. CHECKLIST POR FASE

## Checklist General (usar en cada fase)

```markdown
## Fase X: [Nombre]

### Backend
- [ ] Endpoints implementados
- [ ] Validaciones funcionando
- [ ] Errores manejados correctamente
- [ ] Tests unitarios pasando

### Frontend
- [ ] Componentes creados
- [ ] Integración con API
- [ ] Estados de carga
- [ ] Manejo de errores
- [ ] Responsivo

### Integración
- [ ] Flujo completo funcionando
- [ ] Sin errores en consola
- [ ] Performance aceptable

### Documentación
- [ ] Código comentado
- [ ] README actualizado
```

---

# 17. DEPENDENCIAS ENTRE MÓDULOS

```
┌─────────────────────────────────────────────────────────────────┐
│                    MAPA DE DEPENDENCIAS                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                    ┌─────────┐                                  │
│                    │ FASE 0  │                                  │
│                    │ Entorno │                                  │
│                    └────┬────┘                                  │
│                         │                                       │
│                         ▼                                       │
│                    ┌─────────┐                                  │
│                    │ FASE 1  │                                  │
│                    │Fundament│                                  │
│                    └────┬────┘                                  │
│                         │                                       │
│                         ▼                                       │
│                    ┌─────────┐                                  │
│                    │ FASE 2  │                                  │
│                    │  Auth   │                                  │
│                    └────┬────┘                                  │
│           ┌─────────────┼─────────────┬─────────────┐           │
│           │             │             │             │           │
│           ▼             ▼             ▼             ▼           │
│      ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐     │
│      │ FASE 3  │   │ FASE 5  │   │ FASE 8  │   │ FASE 12 │     │
│      │Clientes │   │Productos│   │Reservas │   │ Config  │     │
│      └────┬────┘   └────┬────┘   └─────────┘   └─────────┘     │
│           │             │                                       │
│           └──────┬──────┘                                       │
│                  │                                              │
│                  ▼                                              │
│             ┌─────────┐                                         │
│             │ FASE 4  │                                         │
│             │Ingresos │                                         │
│             └────┬────┘                                         │
│           ┌──────┼──────┐                                       │
│           │      │      │                                       │
│           ▼      ▼      ▼                                       │
│      ┌─────────┐ │ ┌─────────┐                                  │
│      │ FASE 9  │ │ │ FASE 10 │                                  │
│      │  Timer  │ │ │Pérdidas │                                  │
│      └─────────┘ │ └─────────┘                                  │
│                  │                                              │
│                  ▼                                              │
│             ┌─────────┐                                         │
│             │ FASE 6  │                                         │
│             │ Cierre  │                                         │
│             └────┬────┘                                         │
│                  │                                              │
│                  ▼                                              │
│             ┌─────────┐                                         │
│             │ FASE 7  │                                         │
│             │  Caja   │                                         │
│             └────┬────┘                                         │
│                  │                                              │
│                  ▼                                              │
│             ┌─────────┐                                         │
│             │ FASE 11 │                                         │
│             │Reportes │                                         │
│             └────┬────┘                                         │
│                  │                                              │
│                  ▼                                              │
│             ┌─────────┐                                         │
│             │ FASE 13 │                                         │
│             │ Deploy  │                                         │
│             └─────────┘                                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Resumen de Dependencias

| Fase | Depende de |
|------|------------|
| 0 | - |
| 1 | 0 |
| 2 | 1 |
| 3 | 2 |
| 4 | 3, 5 |
| 5 | 2 |
| 6 | 4, 5 |
| 7 | 6 |
| 8 | 3 |
| 9 | 4, 5 |
| 10 | 4 |
| 11 | 7 |
| 12 | 2 |
| 13 | Todas |

---

# NOTAS IMPORTANTES

## Desarrollo Paralelo Posible

Algunos módulos pueden desarrollarse en paralelo si hay más de un desarrollador:

```
Desarrollador 1:          Desarrollador 2:
─────────────────         ─────────────────
Fase 3: Clientes    ←→    Fase 5: Productos
Fase 4: Ingresos    ←→    Fase 8: Reservas
Fase 6: Cierre      ←→    Fase 9: Timer
```

## MVP (Producto Mínimo Viable)

Si necesitas lanzar más rápido, el MVP incluye:

```
✅ Fases obligatorias para MVP:
   - Fase 0-2: Entorno + Auth
   - Fase 3: Clientes
   - Fase 4: Ingresos
   - Fase 5: Productos
   - Fase 6: Cierre
   - Fase 7: Caja
   - Fase 13: Deploy

⏸️ Pueden esperar para v1.1:
   - Fase 8: Reservas
   - Fase 9: Timer
   - Fase 10: Pérdidas
   - Fase 11: Reportes avanzados
   - Fase 12: Config avanzada
```

**MVP estimado: 10-11 semanas**

---

*Documento: Guía de Desarrollo*
*Versión: 1.0*
*Fecha: Enero 2026*
