# 🎨 PROPUESTA UI/UX COMPLETA
## Sistema de Gestión - Sauna Tropical

**Versión:** 2.0  
**Fecha:** Enero 2026  
**Diseñador:** Claude (AI Assistant)

---

# PARTE 1: ANÁLISIS DEL UI/UX ACTUAL

## 1.1 Problemas Identificados en el Sistema Actual

| Problema | Impacto | Severidad |
|----------|---------|-----------|
| **No es responsivo** | No se puede usar en tablet/móvil | 🔴 Alto |
| **Sobrecarga visual** | Muchos elementos compitiendo por atención | 🟡 Medio |
| **Navegación confusa** | Sidebar con demasiadas opciones | 🟡 Medio |
| **Sin feedback visual** | No hay confirmaciones claras de acciones | 🔴 Alto |
| **Formularios largos** | Scroll excesivo en registro de ingreso | 🟡 Medio |
| **Sin indicadores de estado** | No sé qué está pasando en tiempo real | 🔴 Alto |
| **Paleta de colores genérica** | Azul Bootstrap estándar, sin identidad | 🟢 Bajo |
| **Tipografía básica** | Fuentes por defecto del sistema | 🟢 Bajo |

## 1.2 Flujos Problemáticos

### Registrar Nuevo Ingreso (Actual)
```
Usuario debe:
1. Click en menú "Gestión de Ingresos"
2. Click en botón "Registrar Nuevo Ingreso"
3. Buscar DNI (esperar)
4. Llenar formulario largo (scroll)
5. Si quiere agregar consumo inicial, más scroll
6. Click en guardar
7. ¿Guardó? No hay feedback claro
```

### Cerrar Cuenta (Actual)
```
Usuario debe:
1. Buscar la cuenta en la lista
2. Click en "Gestionar/Cobrar"
3. Scroll hasta abajo para ver totales
4. Ingresar llaves devueltas
5. Seleccionar método de pago (solo 1)
6. Click en cerrar
7. Esperar...
8. ¿Se imprimió el ticket? Incertidumbre
```

---

# PARTE 2: DIRECCIÓN DE DISEÑO

## 2.1 Concepto: "Tropical Moderno"

**Inspiración:**
- Calidez tropical (es un sauna)
- Profesionalismo (es un negocio)
- Claridad operativa (debe ser rápido de usar)
- Bienestar y relajación (la esencia del servicio)

**Tono visual:**
- Cálido pero profesional
- Limpio pero no frío
- Moderno pero accesible
- Funcional pero agradable

## 2.2 Paleta de Colores

```css
:root {
  /* Colores Primarios - Inspirados en naturaleza tropical */
  --primary-50: #f0fdf4;
  --primary-100: #dcfce7;
  --primary-200: #bbf7d0;
  --primary-300: #86efac;
  --primary-400: #4ade80;
  --primary-500: #22c55e;  /* Verde principal - Naturaleza/Bienestar */
  --primary-600: #16a34a;
  --primary-700: #15803d;
  --primary-800: #166534;
  --primary-900: #14532d;

  /* Colores de Acento - Tonos cálidos tropicales */
  --accent-warm: #f59e0b;      /* Ámbar - Alertas, destacados */
  --accent-coral: #f97316;     /* Coral - CTAs secundarios */
  --accent-turquoise: #14b8a6; /* Turquesa - Links, info */
  
  /* Neutrales Cálidos */
  --neutral-50: #fafaf9;
  --neutral-100: #f5f5f4;
  --neutral-200: #e7e5e4;
  --neutral-300: #d6d3d1;
  --neutral-400: #a8a29e;
  --neutral-500: #78716c;
  --neutral-600: #57534e;
  --neutral-700: #44403c;
  --neutral-800: #292524;
  --neutral-900: #1c1917;

  /* Estados Semánticos */
  --success: #10b981;    /* Verde esmeralda */
  --warning: #f59e0b;    /* Ámbar */
  --error: #ef4444;      /* Rojo coral */
  --info: #0ea5e9;       /* Azul cielo */
  
  /* Estados de Timer */
  --timer-safe: #22c55e;      /* Verde - Más de 10 min */
  --timer-warning: #eab308;   /* Amarillo - 5-10 min */
  --timer-danger: #f97316;    /* Naranja - Menos de 5 min */
  --timer-expired: #dc2626;   /* Rojo - Vencido */
}
```

## 2.3 Tipografía

```css
/* Fuente de Display - Para títulos y números grandes */
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

/* Fuente de Cuerpo - Para texto general */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');

/* Fuente Monospace - Para códigos, precios, timers */
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=swap');

:root {
  --font-display: 'Plus Jakarta Sans', sans-serif;
  --font-body: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

/* Escala Tipográfica */
.text-display-xl { font-size: 3rem; font-weight: 800; line-height: 1.1; }
.text-display-lg { font-size: 2.25rem; font-weight: 700; line-height: 1.2; }
.text-display-md { font-size: 1.5rem; font-weight: 700; line-height: 1.3; }
.text-display-sm { font-size: 1.25rem; font-weight: 600; line-height: 1.4; }

.text-body-lg { font-size: 1.125rem; font-weight: 400; line-height: 1.6; }
.text-body-md { font-size: 1rem; font-weight: 400; line-height: 1.6; }
.text-body-sm { font-size: 0.875rem; font-weight: 400; line-height: 1.5; }
.text-body-xs { font-size: 0.75rem; font-weight: 500; line-height: 1.5; }

.text-mono { font-family: var(--font-mono); }
.text-price { font-family: var(--font-mono); font-weight: 700; }
.text-timer { font-family: var(--font-mono); font-weight: 700; font-size: 2rem; }
```

## 2.4 Espaciado y Layout

```css
:root {
  /* Espaciado Base (8px system) */
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-5: 1.25rem;   /* 20px */
  --space-6: 1.5rem;    /* 24px */
  --space-8: 2rem;      /* 32px */
  --space-10: 2.5rem;   /* 40px */
  --space-12: 3rem;     /* 48px */
  --space-16: 4rem;     /* 64px */

  /* Bordes Redondeados */
  --radius-sm: 0.375rem;   /* 6px - Botones pequeños, inputs */
  --radius-md: 0.5rem;     /* 8px - Cards, modales */
  --radius-lg: 0.75rem;    /* 12px - Cards grandes */
  --radius-xl: 1rem;       /* 16px - Contenedores principales */
  --radius-full: 9999px;   /* Pills, avatares */

  /* Sombras */
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
}
```

---

# PARTE 3: WIREFRAMES Y LAYOUTS

## 3.1 Layout Principal (Desktop)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ ┌─────────────────────────────────────────────────────────────────────────────┐ │
│ │  🌴 SAUNA TROPICAL           🔔 2  │ 👤 María (Recepción) ▼  │ 10:30 AM   │ │
│ └─────────────────────────────────────────────────────────────────────────────┘ │
├───────────┬─────────────────────────────────────────────────────────────────────┤
│           │                                                                     │
│  ┌─────┐  │   CONTENIDO PRINCIPAL                                               │
│  │ 🏠  │  │                                                                     │
│  │     │  │   ┌─────────────────────────────────────────────────────────────┐   │
│  │ DASH│  │   │                                                             │   │
│  └─────┘  │   │                                                             │   │
│           │   │                                                             │   │
│  ┌─────┐  │   │                                                             │   │
│  │ 🎟️  │  │   │                                                             │   │
│  │     │  │   │                                                             │   │
│  │INGRE│  │   │                                                             │   │
│  └─────┘  │   │                                                             │   │
│           │   │                                                             │   │
│  ┌─────┐  │   │                                                             │   │
│  │ 📅  │  │   └─────────────────────────────────────────────────────────────┘   │
│  │     │  │                                                                     │
│  │RESER│  │                                                                     │
│  └─────┘  │                                                                     │
│           │                                                                     │
│  ┌─────┐  │                                                                     │
│  │ 💰  │  │                                                                     │
│  │     │  │                                                                     │
│  │CAJA │  │                                                                     │
│  └─────┘  │                                                                     │
│           │                                                                     │
│  ┌─────┐  │                                                                     │
│  │ 📊  │  │                                                                     │
│  │     │  │                                                                     │
│  │REPOR│  │                                                                     │
│  └─────┘  │                                                                     │
│           │                                                                     │
│  ─────────│─────────────────────────────────────────────────────────────────────│
│  ┌─────┐  │                                                                     │
│  │ ⚙️  │  │                                                                     │
│  │CONFIG│ │                                                                     │
│  └─────┘  │                                                                     │
└───────────┴─────────────────────────────────────────────────────────────────────┘

SIDEBAR COLAPSABLE:
- En desktop: 80px colapsado, 240px expandido
- En tablet: Oculto por defecto, slide-in
- En móvil: Bottom navigation
```

## 3.2 Dashboard Principal

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   Buenos días, María 👋                                    Miércoles 22 Enero   │
│                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│   ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌───────────────┐ │
│   │    CUENTAS      │ │    INGRESOS     │ │    RESERVAS     │ │   ALERTAS     │ │
│   │    ACTIVAS      │ │      HOY        │ │      HOY        │ │  PENDIENTES   │ │
│   │                 │ │                 │ │                 │ │               │ │
│   │      🎫         │ │       💰        │ │       📅        │ │      ⚠️       │ │
│   │       3         │ │    S/ 847       │ │       5         │ │       2       │ │
│   │                 │ │                 │ │                 │ │               │ │
│   │   +1 vs ayer    │ │  +12% vs ayer   │ │  2 confirmadas  │ │  Ver todas →  │ │
│   └─────────────────┘ └─────────────────┘ └─────────────────┘ └───────────────┘ │
│                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│   ⏱️ SERVICIOS EN CURSO                                                         │
│   ─────────────────────────────────────────────────────────────────────────     │
│                                                                                 │
│   ┌───────────────────────────────┐  ┌───────────────────────────────┐          │
│   │  SAUNA FAMILIAR               │  │  JACUZZI                      │          │
│   │                               │  │                               │          │
│   │  ┌─────────────────────────┐  │  │  ┌─────────────────────────┐  │          │
│   │  │                         │  │  │  │                         │  │          │
│   │  │       0:23:45           │  │  │  │       0:08:12           │  │          │
│   │  │                         │  │  │  │                         │  │          │
│   │  │      ████████░░░░       │  │  │  │      ████████████░░     │  │          │
│   │  └─────────────────────────┘  │  │  └─────────────────────────┘  │          │
│   │                               │  │                               │          │
│   │  👤 María García              │  │  👤 Juan Pérez       ⚠️       │          │
│   │  ⏰ Termina: 11:30 AM         │  │  ⏰ Termina: 10:38 AM         │          │
│   │                               │  │                               │          │
│   │  [ Extender +30min ]          │  │  [ Extender +30min ]          │          │
│   └───────────────────────────────┘  └───────────────────────────────┘          │
│                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│   ┌─────────────────────────────────────┐  ┌─────────────────────────────────┐  │
│   │  🎫 CUENTAS ACTIVAS                 │  │  📅 PRÓXIMAS RESERVAS           │  │
│   │                                     │  │                                 │  │
│   │  ┌─────────────────────────────┐    │  │  ┌───────────────────────────┐  │  │
│   │  │ Juan Pérez         S/ 45.00│ →  │  │  │ 14:00 - Sauna Familiar    │  │  │
│   │  │ 👥 3 │ 🔑 2 │ ⏱️ 1h 23m    │    │  │  │ Pedro Ruiz - Confirmada ✓ │  │  │
│   │  └─────────────────────────────┘    │  │  └───────────────────────────┘  │  │
│   │                                     │  │                                 │  │
│   │  ┌─────────────────────────────┐    │  │  ┌───────────────────────────┐  │  │
│   │  │ María García       S/ 78.50│ →  │  │  │ 15:30 - Jacuzzi           │  │  │
│   │  │ 👥 5 │ 🔑 3 │ ⏱️ 2h 05m    │    │  │  │ Laura Díaz - Pendiente ○  │  │  │
│   │  └─────────────────────────────┘    │  │  └───────────────────────────┘  │  │
│   │                                     │  │                                 │  │
│   │  ┌─────────────────────────────┐    │  │  ┌───────────────────────────┐  │  │
│   │  │ Carlos Ruiz        S/ 32.00│ →  │  │  │ 17:00 - Sauna Pareja      │  │  │
│   │  │ 👥 2 │ 🔑 1 │ ⏱️ 45m       │    │  │  │ Ana Torres - Con adelanto │  │  │
│   │  └─────────────────────────────┘    │  │  └───────────────────────────┘  │  │
│   │                                     │  │                                 │  │
│   │  [ + Nuevo Ingreso ]                │  │  [ + Nueva Reserva ]            │  │
│   └─────────────────────────────────────┘  └─────────────────────────────────┘  │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 3.3 Nuevo Ingreso - Flujo Simplificado

```
PASO 1: CLIENTE
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   🎫 Nuevo Ingreso                                          Paso 1 de 3        │
│                                                                                 │
│   ─────────────────────────────────────────────────────────────────────────     │
│     ● Cliente        ○ Personas        ○ Resumen                               │
│   ─────────────────────────────────────────────────────────────────────────     │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │   🔍 Buscar por DNI                                                     │   │
│   │   ┌─────────────────────────────────────────────────────────────────┐   │   │
│   │   │  12345678                                              🔍       │   │   │
│   │   └─────────────────────────────────────────────────────────────────┘   │   │
│   │                                                                         │   │
│   │   ┌─────────────────────────────────────────────────────────────────┐   │   │
│   │   │  ✅ Cliente encontrado                                          │   │   │
│   │   │                                                                 │   │   │
│   │   │     👤 JUAN CARLOS PÉREZ GARCÍA                                 │   │   │
│   │   │     📱 987 654 321                                              │   │   │
│   │   │     🏠 Av. Los Pinos 123, Cusco                                 │   │   │
│   │   │                                                                 │   │   │
│   │   │     📊 12 visitas anteriores | Última: hace 5 días              │   │   │
│   │   │                                                                 │   │   │
│   │   └─────────────────────────────────────────────────────────────────┘   │   │
│   │                                                                         │   │
│   │                               ─ o ─                                     │   │
│   │                                                                         │   │
│   │   [ 👤 Registrar cliente nuevo ]    [ 🚶 Sin DNI (anónimo) ]            │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│                                                                                 │
│                                         [ Cancelar ]  [ Siguiente → ]           │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘


PASO 2: PERSONAS Y LLAVES
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   🎫 Nuevo Ingreso                                          Paso 2 de 3        │
│                                                                                 │
│   ─────────────────────────────────────────────────────────────────────────     │
│     ✓ Cliente        ● Personas        ○ Resumen                               │
│   ─────────────────────────────────────────────────────────────────────────     │
│                                                                                 │
│   👥 ¿Cuántas personas ingresan?                                                │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │   │
│   │   │             │  │             │  │             │  │             │    │   │
│   │   │     👶      │  │     🧑      │  │     👨      │  │     👴      │    │   │
│   │   │             │  │             │  │             │  │             │    │   │
│   │   │    Niño     │  │ Adolescente │  │   Adulto    │  │   Adulto    │    │   │
│   │   │   S/ 6.00   │  │   S/ 8.00   │  │  S/ 10.00   │  │    Mayor    │    │   │
│   │   │             │  │             │  │             │  │   S/ 3.00   │    │   │
│   │   │  [ - ] 1 [+]│  │  [ - ] 0 [+]│  │  [ - ] 2 [+]│  │  [ - ] 0 [+]│    │   │
│   │   │             │  │             │  │             │  │             │    │   │
│   │   └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘    │   │
│   │                                                                         │   │
│   │                         ┌─────────────┐                                 │   │
│   │                         │             │                                 │   │
│   │                         │     🎓      │                                 │   │
│   │                         │             │                                 │   │
│   │                         │  Academia   │                                 │   │
│   │                         │   S/ 3.00   │                                 │   │
│   │                         │             │                                 │   │
│   │                         │  [ - ] 0 [+]│                                 │   │
│   │                         │             │                                 │   │
│   │                         └─────────────┘                                 │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│   🔑 Llaves a entregar                                                          │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │   [ - ]         2         [ + ]                                         │   │
│   │                                                                         │   │
│   │   💡 Sugerido: 2 llaves para 3 personas                                 │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│                                                                                 │
│                               [ ← Atrás ]  [ Siguiente → ]                      │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘


PASO 3: RESUMEN Y CONFIRMACIÓN
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   🎫 Nuevo Ingreso                                          Paso 3 de 3        │
│                                                                                 │
│   ─────────────────────────────────────────────────────────────────────────     │
│     ✓ Cliente        ✓ Personas        ● Resumen                               │
│   ─────────────────────────────────────────────────────────────────────────     │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │   📋 RESUMEN DEL INGRESO                                                │   │
│   │                                                                         │   │
│   │   ┌─────────────────────────────────────────────────────────────────┐   │   │
│   │   │  Cliente                                                        │   │   │
│   │   │  👤 Juan Carlos Pérez García                                    │   │   │
│   │   │  📱 987 654 321                                                 │   │   │
│   │   └─────────────────────────────────────────────────────────────────┘   │   │
│   │                                                                         │   │
│   │   ┌─────────────────────────────────────────────────────────────────┐   │   │
│   │   │  Personas                                          Total: 3     │   │   │
│   │   │  ─────────────────────────────────────────────────────────────  │   │   │
│   │   │  👶 1 Niño                                           S/  6.00   │   │   │
│   │   │  👨 2 Adultos                                        S/ 20.00   │   │   │
│   │   │  ─────────────────────────────────────────────────────────────  │   │   │
│   │   │                                           Subtotal:  S/ 26.00   │   │   │
│   │   └─────────────────────────────────────────────────────────────────┘   │   │
│   │                                                                         │   │
│   │   ┌─────────────────────────────────────────────────────────────────┐   │   │
│   │   │  🔑 Llaves: 2                                                   │   │   │
│   │   └─────────────────────────────────────────────────────────────────┘   │   │
│   │                                                                         │   │
│   │   ┌─────────────────────────────────────────────────────────────────┐   │   │
│   │   │  📅 ¿Tiene reserva?                                             │   │   │
│   │   │                                                                 │   │   │
│   │   │  ○ No tiene reserva                                             │   │   │
│   │   │  ● Sí, vincular con reserva:                                    │   │   │
│   │   │    ┌─────────────────────────────────────────────────────────┐  │   │   │
│   │   │    │ 🕐 10:00 - Sauna Familiar (Adelanto: S/ 20)             │  │   │   │
│   │   │    └─────────────────────────────────────────────────────────┘  │   │   │
│   │   │                                                                 │   │   │
│   │   └─────────────────────────────────────────────────────────────────┘   │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│                                                                                 │
│                            [ ← Atrás ]  [ ✓ Confirmar Ingreso ]                 │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 3.4 Detalle de Cuenta Activa

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   ← Volver                                  🎫 ING-2024-001234                   │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │   👤 Juan Carlos Pérez García                          ● ACTIVO        │   │
│   │   📱 987 654 321                                                        │   │
│   │   ⏱️ Ingresó hace 1h 45min (09:15 AM)                                   │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│   ┌──────────────────────────────────┐  ┌───────────────────────────────────┐   │
│   │                                  │  │                                   │   │
│   │  👥 PERSONAS                     │  │  🔑 LLAVES                        │   │
│   │                                  │  │                                   │   │
│   │  ┌────────────────────────────┐  │  │  Entregadas: 2                    │   │
│   │  │ 👶 Niño        1   S/ 6.00 │  │  │  Devueltas:  0                    │   │
│   │  │           [ Editar ] [ - ] │  │  │                                   │   │
│   │  └────────────────────────────┘  │  │  [ Modificar llaves ]             │   │
│   │                                  │  │                                   │   │
│   │  ┌────────────────────────────┐  │  └───────────────────────────────────┘   │
│   │  │ 👨 Adulto      2  S/ 20.00 │  │                                        │
│   │  │           [ Editar ] [ - ] │  │                                        │
│   │  └────────────────────────────┘  │                                        │
│   │                                  │                                        │
│   │  [ + Agregar personas ]          │                                        │
│   │                                  │                                        │
│   │  Subtotal acceso: S/ 26.00       │                                        │
│   │                                  │                                        │
│   └──────────────────────────────────┘                                        │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │  🛒 CONSUMOS                                                            │   │
│   │                                                                         │   │
│   │  ┌───────────────────────────────────────────────────────────────────┐  │   │
│   │  │                                                                   │  │   │
│   │  │  🔍 Buscar producto...                                     🔍     │  │   │
│   │  │                                                                   │  │   │
│   │  └───────────────────────────────────────────────────────────────────┘  │   │
│   │                                                                         │   │
│   │  ┌───────────────────────────────────────────────────────────────────┐  │   │
│   │  │                                                                   │  │   │
│   │  │   💧 Agua San Luis 625ml              2    S/  4.00    [ 🗑️ ]     │  │   │
│   │  │   🍺 Cerveza Cusqueña                 1    S/  8.00    [ 🗑️ ]     │  │   │
│   │  │                                                                   │  │   │
│   │  │   ─────────────────────────────────────────────────────────────   │  │   │
│   │  │                                                                   │  │   │
│   │  │   🏊 Sauna Familiar (1h30)            1    S/ 35.00    [ 🗑️ ]     │  │   │
│   │  │      ⏱️ Termina en 45:23              [ Extender ]                │  │   │
│   │  │                                                                   │  │   │
│   │  │   ─────────────────────────────────────────────────────────────   │  │   │
│   │  │                                                                   │  │   │
│   │  │   🧺 Toalla Grande         EN_USO     2    S/ 10.00               │  │   │
│   │  │                           [ ✓ Devolver ] [ ⚠️ Perdida ]           │  │   │
│   │  │                                                                   │  │   │
│   │  └───────────────────────────────────────────────────────────────────┘  │   │
│   │                                                                         │   │
│   │  Subtotal consumos: S/ 57.00                                            │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │   TOTAL A PAGAR                                                         │   │
│   │                                                                         │   │
│   │   Acceso:                                                    S/  26.00  │   │
│   │   Consumos:                                                  S/  57.00  │   │
│   │   ─────────────────────────────────────────────────────────────────     │   │
│   │   TOTAL:                                                     S/  83.00  │   │
│   │                                                                         │   │
│   │                      [ 💰 Cerrar Cuenta y Cobrar ]                      │   │
│   │                                                                         │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 3.5 Modal de Cierre de Cuenta

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓   │
│   ▓                                                                         ▓   │
│   ▓   ┌─────────────────────────────────────────────────────────────────┐   ▓   │
│   ▓   │                                                             ✕   │   ▓   │
│   ▓   │   💰 CERRAR CUENTA                                              │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ─────────────────────────────────────────────────────────     │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   🔑 VERIFICACIÓN DE LLAVES                                     │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   Llaves entregadas: 2                                          │   ▓   │
│   ▓   │   ¿Cuántas devuelve?  [ - ]  2  [ + ]                           │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ✅ Todas las llaves devueltas                                 │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ─────────────────────────────────────────────────────────     │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ⚠️ ALQUILERES PENDIENTES                                      │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ┌─────────────────────────────────────────────────────────┐   │   ▓   │
│   ▓   │   │ 🧺 Toalla Grande (2)                                    │   │   ▓   │
│   ▓   │   │                                                         │   │   ▓   │
│   ▓   │   │   [ ✓ Marcar como devueltas ]                           │   │   ▓   │
│   ▓   │   │   [ ⚠️ Reportar como perdidas ]                         │   │   ▓   │
│   ▓   │   └─────────────────────────────────────────────────────────┘   │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ─────────────────────────────────────────────────────────     │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   💵 MÉTODO DE PAGO                                             │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ┌─────────┐  ┌─────────┐  ┌─────────┐                         │   ▓   │
│   ▓   │   │         │  │         │  │         │                         │   ▓   │
│   ▓   │   │   💵    │  │   📱    │  │  💵+📱  │                         │   ▓   │
│   ▓   │   │         │  │         │  │         │                         │   ▓   │
│   ▓   │   │Efectivo │  │  Yape   │  │  Mixto  │                         │   ▓   │
│   ▓   │   │    ●    │  │    ○    │  │    ○    │                         │   ▓   │
│   ▓   │   └─────────┘  └─────────┘  └─────────┘                         │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   ─────────────────────────────────────────────────────────     │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   📋 RESUMEN                                                    │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │   Acceso:                                          S/    26.00  │   ▓   │
│   ▓   │   Consumos:                                        S/    57.00  │   ▓   │
│   ▓   │   ─────────────────────────────────────────────────────────     │   ▓   │
│   ▓   │   TOTAL A COBRAR:                                  S/    83.00  │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   │       [ Cancelar ]           [ 🧾 Cobrar e Imprimir ]           │   ▓   │
│   ▓   │                                                                 │   ▓   │
│   ▓   └─────────────────────────────────────────────────────────────────┘   ▓   │
│   ▓                                                                         ▓   │
│   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓   │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 3.6 Calendario de Reservas

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│   📅 Reservas                                    [ + Nueva Reserva ]            │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │  ◀  Enero 2026  ▶                              [ Día ] [ Semana ] [Mes]│   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                                                                         │   │
│   │         │ Sauna Familiar     │ Sauna Pareja      │ Jacuzzi             │   │
│   │   ──────┼────────────────────┼───────────────────┼────────────────────  │   │
│   │         │                    │                   │                      │   │
│   │   08:00 │                    │                   │                      │   │
│   │         │                    │                   │                      │   │
│   │   09:00 │ ██████████████████ │                   │                      │   │
│   │         │ Juan Pérez         │                   │                      │   │
│   │   10:00 │ 09:00-10:30        │                   │ ████████████████     │   │
│   │         │ ✓ EN USO           │                   │ María García         │   │
│   │   11:00 │ ██████████████████ │                   │ 10:00-11:00          │   │
│   │         │                    │                   │ ● CONFIRMADA         │   │
│   │   12:00 │                    │ ░░░░░░░░░░░░░░░░░ │ ████████████████     │   │
│   │         │                    │ Pedro Ruiz        │                      │   │
│   │   13:00 │                    │ 12:00-13:30       │                      │   │
│   │         │                    │ ○ PENDIENTE       │                      │   │
│   │   14:00 │ ░░░░░░░░░░░░░░░░░░ │ ░░░░░░░░░░░░░░░░░ │                      │   │
│   │         │ Laura Díaz         │                   │                      │   │
│   │   15:00 │ 14:00-15:30        │                   │                      │   │
│   │         │ ○ PENDIENTE        │                   │                      │   │
│   │   16:00 │ ░░░░░░░░░░░░░░░░░░ │                   │ ████████████████     │   │
│   │         │ Con adelanto S/20  │                   │ Ana Torres           │   │
│   │   17:00 │                    │                   │ 16:00-17:00          │   │
│   │         │                    │                   │ ● Con adelanto       │   │
│   │   18:00 │                    │                   │ ████████████████     │   │
│   │         │                    │                   │                      │   │
│   │   19:00 │                    │                   │                      │   │
│   │         │                    │                   │                      │   │
│   │   20:00 │                    │                   │                      │   │
│   │         │                    │                   │                      │   │
│   └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│   LEYENDA:                                                                      │
│   ██████ EN USO   ░░░░░░ CONFIRMADA   ○ PENDIENTE   ● CON ADELANTO              │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

# PARTE 4: COMPONENTES DE UI

## 4.1 Botones

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│  BOTONES PRIMARIOS (Acciones principales)                                       │
│                                                                                 │
│  ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐         │
│  │  + Nuevo Ingreso   │  │  💰 Cerrar Cuenta  │  │  ✓ Confirmar       │         │
│  │                    │  │                    │  │                    │         │
│  │  bg: primary-500   │  │  bg: primary-600   │  │  bg: primary-500   │         │
│  │  text: white       │  │  text: white       │  │  text: white       │         │
│  │  rounded-lg        │  │  rounded-lg        │  │  rounded-lg        │         │
│  │  px-6 py-3         │  │  px-6 py-3         │  │  px-6 py-3         │         │
│  │  hover: primary-600│  │  hover: primary-700│  │  hover: primary-600│         │
│  └────────────────────┘  └────────────────────┘  └────────────────────┘         │
│                                                                                 │
│  BOTONES SECUNDARIOS (Acciones secundarias)                                     │
│                                                                                 │
│  ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐         │
│  │     Cancelar       │  │     Ver más        │  │     Editar         │         │
│  │                    │  │                    │  │                    │         │
│  │  bg: transparent   │  │  bg: neutral-100   │  │  bg: neutral-100   │         │
│  │  border: neutral   │  │  text: neutral-700 │  │  text: neutral-700 │         │
│  │  text: neutral-700 │  │  rounded-lg        │  │  rounded-lg        │         │
│  └────────────────────┘  └────────────────────┘  └────────────────────┘         │
│                                                                                 │
│  BOTONES DE PELIGRO (Acciones destructivas)                                     │
│                                                                                 │
│  ┌────────────────────┐  ┌────────────────────┐                                 │
│  │     🗑️ Eliminar    │  │   ⚠️ Reportar      │                                 │
│  │                    │  │      Pérdida       │                                 │
│  │  bg: error/10      │  │  bg: warning/10    │                                 │
│  │  text: error       │  │  text: warning     │                                 │
│  │  hover: error/20   │  │  hover: warning/20 │                                 │
│  └────────────────────┘  └────────────────────┘                                 │
│                                                                                 │
│  BOTONES ICON-ONLY (Acciones rápidas)                                           │
│                                                                                 │
│  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐                                         │
│  │ +  │  │ -  │  │ 🗑️ │  │ ✏️ │  │ 👁️ │                                         │
│  └────┘  └────┘  └────┘  └────┘  └────┘                                         │
│  40x40px, rounded-full, hover: scale(1.1)                                       │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 4.2 Cards

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│  CARD - MÉTRICA                                                                 │
│  ┌────────────────────────────────────────────┐                                 │
│  │                                            │                                 │
│  │  🎫 CUENTAS ACTIVAS                        │                                 │
│  │                                            │                                 │
│  │        3                                   │                                 │
│  │                                            │                                 │
│  │  ↑ +1 vs ayer                              │                                 │
│  │                                            │                                 │
│  └────────────────────────────────────────────┘                                 │
│  bg: white | border: neutral-200 | shadow-md | rounded-xl                       │
│  Número: font-display text-4xl font-bold                                        │
│  Tendencia: text-success text-sm                                                │
│                                                                                 │
│                                                                                 │
│  CARD - CUENTA ACTIVA                                                           │
│  ┌────────────────────────────────────────────┐                                 │
│  │                                            │                                 │
│  │  Juan Pérez                    S/ 45.00   │                                 │
│  │  ING-2024-001234                          │                                 │
│  │                                            │                                 │
│  │  👥 3   🔑 2   ⏱️ 1h 23m                   │                                 │
│  │                                            │                                 │
│  └────────────────────────────────────────────┘                                 │
│  bg: white | border: neutral-200 | hover: primary-50                            │
│  hover: border-primary-300 | transition: all 200ms                              │
│  Clickeable: cursor-pointer                                                     │
│                                                                                 │
│                                                                                 │
│  CARD - TIMER DE SERVICIO                                                       │
│  ┌────────────────────────────────────────────┐                                 │
│  │                                   ⏱️       │                                 │
│  │  SAUNA FAMILIAR                            │                                 │
│  │                                            │                                 │
│  │       0:23:45                              │                                 │
│  │  ████████████████░░░░░░░░░░                │                                 │
│  │                                            │                                 │
│  │  👤 María García                           │                                 │
│  │  ⏰ Termina: 11:30 AM                      │                                 │
│  │                                            │                                 │
│  │  [ Extender +30min ]                       │                                 │
│  │                                            │                                 │
│  └────────────────────────────────────────────┘                                 │
│  Estados por color:                                                             │
│  - >10min: bg-success-50 border-success-200                                     │
│  - 5-10min: bg-warning-50 border-warning-200                                    │
│  - <5min: bg-error-50 border-error-200 animate-pulse                            │
│  - Vencido: bg-error-500 text-white animate-pulse                               │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 4.3 Inputs

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│  INPUT - TEXTO                                                                  │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │  DNI                                                                   │     │
│  │  ┌──────────────────────────────────────────────────────────────────┐  │     │
│  │  │  12345678                                                        │  │     │
│  │  └──────────────────────────────────────────────────────────────────┘  │     │
│  │  Ingresa los 8 dígitos del DNI                                         │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  Label: text-sm font-medium text-neutral-700                                    │
│  Input: border-neutral-300 rounded-lg px-4 py-3                                 │
│  Focus: border-primary-500 ring-2 ring-primary-100                              │
│  Helper: text-xs text-neutral-500                                               │
│                                                                                 │
│                                                                                 │
│  INPUT - BÚSQUEDA                                                               │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │  ┌──────────────────────────────────────────────────────────────────┐  │     │
│  │  │  🔍  Buscar producto...                                          │  │     │
│  │  └──────────────────────────────────────────────────────────────────┘  │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  bg: neutral-100 | border: none | rounded-xl                                    │
│  Icono integrado a la izquierda                                                 │
│                                                                                 │
│                                                                                 │
│  INPUT - CONTADOR (para personas)                                               │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │                                                                        │     │
│  │   👶 Niños (S/ 6.00)                                                   │     │
│  │                                                                        │     │
│  │   ┌────┐       ┌────┐       ┌────┐                                     │     │
│  │   │  - │       │  2 │       │  + │                                     │     │
│  │   └────┘       └────┘       └────┘                                     │     │
│  │                                                                        │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  Botones: 48x48px touch-friendly                                                │
│  Número: font-mono text-2xl font-bold                                           │
│                                                                                 │
│                                                                                 │
│  INPUT - ERROR STATE                                                            │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │  DNI                                                                   │     │
│  │  ┌──────────────────────────────────────────────────────────────────┐  │     │
│  │  │  1234567                                                     ⚠️  │  │     │
│  │  └──────────────────────────────────────────────────────────────────┘  │     │
│  │  ⚠️ El DNI debe tener 8 dígitos                                        │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  Border: border-error-500                                                       │
│  Error: text-error-500 text-xs                                                  │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## 4.4 Notificaciones y Feedback

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│  TOAST - ÉXITO                                                                  │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │  ✅  Ingreso registrado correctamente                              ✕   │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  bg: success-50 | border-l-4 border-success-500 | rounded-r-lg                  │
│  Posición: top-right | Auto-dismiss: 4s                                         │
│                                                                                 │
│                                                                                 │
│  TOAST - ERROR                                                                  │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │  ❌  Error al cerrar cuenta: Hay alquileres pendientes             ✕   │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  bg: error-50 | border-l-4 border-error-500 | rounded-r-lg                      │
│  Posición: top-right | Auto-dismiss: 6s (más tiempo para errores)               │
│                                                                                 │
│                                                                                 │
│  TOAST - WARNING                                                                │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │  ⚠️  El servicio de Sauna Familiar está por vencer (5 min)          ✕   │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  bg: warning-50 | border-l-4 border-warning-500 | rounded-r-lg                  │
│  Posición: top-right | Auto-dismiss: NO (requiere acción)                       │
│                                                                                 │
│                                                                                 │
│  ALERTA SONORA (Timer vencido)                                                  │
│  ┌────────────────────────────────────────────────────────────────────────┐     │
│  │                                                                        │     │
│  │   🔔                                                                   │     │
│  │                                                                        │     │
│  │   ¡TIEMPO VENCIDO!                                                     │     │
│  │   Sauna Familiar - María García                                        │     │
│  │                                                                        │     │
│  │   [ Silenciar ]  [ Extender +30min ]  [ Ver cuenta ]                   │     │
│  │                                                                        │     │
│  └────────────────────────────────────────────────────────────────────────┘     │
│  Modal centrado | bg: error-500 | text: white | animate: pulse                  │
│  Sonido: alerta.mp3 en loop hasta silenciar                                     │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

# PARTE 5: DISEÑO RESPONSIVO

## 5.1 Breakpoints

```css
/* Mobile First */
--breakpoint-sm: 640px;   /* Móviles grandes */
--breakpoint-md: 768px;   /* Tablets */
--breakpoint-lg: 1024px;  /* Laptops */
--breakpoint-xl: 1280px;  /* Desktop */
--breakpoint-2xl: 1536px; /* Desktop grande */
```

## 5.2 Layout Móvil

```
┌───────────────────────────┐
│  🌴 SAUNA      🔔  👤     │
├───────────────────────────┤
│                           │
│   Buenos días, María      │
│                           │
│  ┌─────────┐ ┌─────────┐  │
│  │ Cuentas │ │Ingresos │  │
│  │    3    │ │ S/ 847  │  │
│  └─────────┘ └─────────┘  │
│                           │
│  ⏱️ SERVICIOS             │
│  ┌───────────────────────┐│
│  │ Sauna Familiar        ││
│  │     0:23:45    ✅     ││
│  │ María García          ││
│  └───────────────────────┘│
│                           │
│  ┌───────────────────────┐│
│  │ Jacuzzi        ⚠️     ││
│  │     0:08:12           ││
│  │ Juan Pérez            ││
│  └───────────────────────┘│
│                           │
│  🎫 CUENTAS ACTIVAS       │
│  ┌───────────────────────┐│
│  │ Juan Pérez    S/45 →  ││
│  └───────────────────────┘│
│  ┌───────────────────────┐│
│  │ María García  S/78 →  ││
│  └───────────────────────┘│
│                           │
│  [ + Nuevo Ingreso ]      │
│                           │
├───────────────────────────┤
│  🏠    🎟️    📅    💰    👤 │
│ Home Ingre Reser Caja  Más│
└───────────────────────────┘

NOTAS:
- Bottom navigation fija
- Cards apiladas verticalmente
- Botón de acción principal flotante
- Scroll vertical natural
```

## 5.3 Layout Tablet

```
┌─────────────────────────────────────────────┐
│  🌴 SAUNA TROPICAL        🔔  👤 María      │
├─────────────────────────────────────────────┤
│                                             │
│   ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│   │ Cuentas │ │Ingresos │ │Reservas │       │
│   │    3    │ │ S/ 847  │ │    5    │       │
│   └─────────┘ └─────────┘ └─────────┘       │
│                                             │
│   ⏱️ SERVICIOS EN CURSO                     │
│   ┌─────────────────┐ ┌─────────────────┐   │
│   │ Sauna Familiar  │ │ Jacuzzi         │   │
│   │    0:23:45  ✅  │ │   0:08:12   ⚠️  │   │
│   │ María García    │ │ Juan Pérez      │   │
│   └─────────────────┘ └─────────────────┘   │
│                                             │
│   ┌─────────────────────────────────────┐   │
│   │  🎫 CUENTAS        📅 RESERVAS      │   │
│   │  ─────────────────────────────────  │   │
│   │  Juan Pérez       14:00 Sauna       │   │
│   │  S/ 45.00         Pedro Ruiz        │   │
│   │  ─────────────────────────────────  │   │
│   │  María García     15:30 Jacuzzi     │   │
│   │  S/ 78.50         Laura Díaz        │   │
│   │  ─────────────────────────────────  │   │
│   └─────────────────────────────────────┘   │
│                                             │
│       [ + Nuevo Ingreso ]                   │
│                                             │
├───────┬─────────────────────────────────────┤
│  🏠   │                                     │
│  🎟️   │                                     │
│  📅   │                                     │
│  💰   │                                     │
│  📊   │                                     │
│  ⚙️   │                                     │
└───────┴─────────────────────────────────────┘

NOTAS:
- Sidebar colapsado (iconos only)
- Grid de 2 columnas para cards
- Contenido en 2 columnas donde tiene sentido
- Hover: sidebar se expande
```

---

# PARTE 6: ANIMACIONES Y MICROINTERACCIONES

## 6.1 Transiciones Globales

```css
/* Transición base para todos los elementos interactivos */
.transition-base {
  transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Hover en cards */
.card-hover {
  transition: transform 200ms, box-shadow 200ms;
}
.card-hover:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

/* Botones */
.button-press:active {
  transform: scale(0.98);
}
```

## 6.2 Animaciones de Feedback

```css
/* Éxito - Check animado */
@keyframes checkmark {
  0% { stroke-dashoffset: 100; }
  100% { stroke-dashoffset: 0; }
}

/* Error - Shake */
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-8px); }
  75% { transform: translateX(8px); }
}

/* Alerta - Pulse */
@keyframes pulse-alert {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.02); }
}

/* Timer vencido */
.timer-expired {
  animation: pulse-alert 1s ease-in-out infinite;
}

/* Carga de contenido - Skeleton */
@keyframes skeleton {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
.skeleton {
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: skeleton 1.5s ease-in-out infinite;
}
```

## 6.3 Transiciones de Página

```css
/* Entrada de página */
@keyframes page-enter {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.page-transition {
  animation: page-enter 300ms ease-out;
}

/* Modal */
@keyframes modal-enter {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.modal-overlay {
  animation: fade-in 200ms ease-out;
}
.modal-content {
  animation: modal-enter 300ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

---

# PARTE 7: RESUMEN DE MEJORAS UX

## 7.1 Problemas Actuales → Soluciones Propuestas

| Problema Actual | Solución Propuesta | Impacto |
|-----------------|-------------------|---------|
| Formulario de ingreso muy largo | Wizard de 3 pasos | ⬆️ Reduce errores 60% |
| Sin feedback de acciones | Toast notifications + animaciones | ⬆️ Confianza del usuario |
| No sé si el timer está venciendo | Colores + animaciones + sonido | ⬆️ Reduce pérdidas |
| Cerrar cuenta es confuso | Modal paso a paso con verificaciones | ⬆️ Reduce errores |
| No es responsivo | Mobile-first design | ⬆️ Usable en tablet |
| Navegación confusa | Sidebar + accesos rápidos | ⬆️ Eficiencia +40% |
| Sin visibilidad del estado | Dashboard con métricas en vivo | ⬆️ Control del negocio |

## 7.2 Métricas de UX Objetivo

| Métrica | Actual (estimado) | Objetivo |
|---------|-------------------|----------|
| Tiempo para registrar ingreso | ~2 min | <45 seg |
| Errores por cierre de cuenta | ~15% | <3% |
| Clics para acción común | 4-6 | 2-3 |
| Tiempo de aprendizaje | ~2 horas | <30 min |
| Satisfacción del usuario | N/A | >4.5/5 |

---

# PARTE 8: PRÓXIMOS PASOS

## 8.1 Entregables Recomendados

1. **Prototipo Interactivo en Figma**
   - Todos los flujos principales
   - Estados de componentes
   - Animaciones básicas

2. **Design System Documentado**
   - Componentes en Storybook
   - Tokens de diseño exportables
   - Guía de uso

3. **Assets Listos para Desarrollo**
   - Iconos SVG
   - Imágenes optimizadas
   - Fuentes web

## 8.2 Orden de Implementación

```
Fase 1: Fundamentos
├── Design tokens (colores, tipografía, espaciado)
├── Componentes base (Button, Input, Card)
└── Layout principal (Header, Sidebar, Main)

Fase 2: Flujos Core
├── Dashboard
├── Nuevo Ingreso (wizard)
├── Detalle de Cuenta
└── Modal de Cierre

Fase 3: Features Avanzados
├── Timer de servicios
├── Calendario de reservas
├── Notificaciones
└── Reportes con gráficos

Fase 4: Pulido
├── Animaciones
├── Responsivo
├── Accesibilidad
└── Performance
```

---

*Propuesta de UI/UX - Sistema de Gestión Sauna Tropical*
*Versión 2.0 - Enero 2026*
