# Especificación de Diseño y Arquitectura: Tarjeta de Visitas Activas (Panamericana)

> **Documento de análisis técnico y de UI**: Extraído de `C:\laragon\www\sauna_panamericana\frontend\src\modules\dashboard\VisitasActivas.tsx`.
> **Destinatario**: Agente Desarrollador para implementar o alinear en `sistema_s` (`ActiveAccountsPage.tsx` / `CuentaCard`).

---

## 1. Visión General del Componente

La tarjeta de cliente activo en **Sauna Panamericana** (`VisitasActivas.tsx`) es el componente central de visualización y operación rápida de clientes en sala.
Presenta una estética moderna, limpia y de alta densidad de información, fundamentada en:
- **Curvatura pronunciada:** Radio ultra redondeado (`rounded-[2.5rem]`).
- **Paleta cromática esmeralda:** Fondos blancos con acentos verde esmeralda (`emerald-600`, `emerald-500`, `emerald-200`, `emerald-50`).
- **Micro-interacciones táctiles:** Sombras dinámicas al hacer hover, animaciones ping en indicadores de estado y transiciones en botones (`active:scale-90`, `active:scale-95`).
- **Jerarquía tipográfica compacta y de alto contraste:** Tipografías gruesas (`font-black`) con textos en mayúsculas y tracking amplio (`tracking-widest`, `tracking-[0.1em]`, `text-[8px]`, `text-[9px]`, `text-[10px]`).

---

## 2. Estructura y Dimensiones del Contenedor Principal

### Código de clases
```tsx
<div 
  key={visita.id} 
  className="bg-white p-6 rounded-[2.5rem] group relative overflow-hidden border-2 border-emerald-200 hover:border-emerald-400 shadow-xl shadow-emerald-900/5 hover:shadow-2xl hover:shadow-emerald-900/10 transition-all duration-300"
>
  <div className="flex flex-col gap-4 relative z-10">
    {/* Contenido interno */}
  </div>
</div>
```

### Especificaciones técnicas del contenedor
| Propiedad | Valor Tailwind | Efecto Visual |
| :--- | :--- | :--- |
| **Fondo** | `bg-white` | Blanco puro |
| **Padding** | `p-6` (24px) | Espacio interno generoso y equilibrado |
| **Borde** | `border-2 border-emerald-200` | Borde verde claro bien delimitado |
| **Hover Borde** | `hover:border-emerald-400` | Realce interactivo al enfocar |
| **Borde Redondeado** | `rounded-[2.5rem]` (40px) | Estilo squircle orgánico característico |
| **Sombra Normal** | `shadow-xl shadow-emerald-900/5` | Sombra suave con tinte verde esmeralda profundo |
| **Sombra Hover** | `hover:shadow-2xl hover:shadow-emerald-900/10` | Elevación tridimensional notoria al pasar el cursor |
| **Transición** | `transition-all duration-300` | Suavidad en cambios de estado |
| **Subcontenedor** | `flex flex-col gap-4 relative z-10` | Separación vertical uniforme de 16px (`gap-4`) |

---

## 3. Cabecera (Header de la Card)

La cabecera alinea horizontalmente en una sola fila:
1. El bloque indicador de Llave (squircle 56x56 px con punto animado).
2. El bloque central de datos del cliente (nombre, botón edición, badges y estado activo).
3. Los botones de acción rápida de gestión (gestionar llaves y eliminar/anular).

```tsx
<div className="flex items-center gap-4">
    {/* 1. Bloque de Llave */}
    <div className="relative shrink-0">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-sm transition-colors duration-300 p-2 ${
            visita.llaves.length > 0 
                ? 'bg-emerald-600 text-white border-emerald-500' 
                : 'bg-gray-100 text-gray-400 border-gray-200'
        }`}>
            <span className="text-xl font-black tracking-tighter text-center leading-none">
                {visita.llaves.length > 0 
                    ? visita.llaves.map(ll => ll.numero).sort((a, b) => a - b).join(', ')
                    : 'S/L'}
            </span>
        </div>
        {/* Punto de estado activo con ping */}
        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
            <div className="w-1 h-1 bg-white rounded-full animate-ping"></div>
        </div>
    </div>

    {/* 2. Información del Cliente */}
    <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
            <h4 className="text-base font-black text-gray-900 tracking-tight truncate leading-tight">
                {visita.cliente.nombre}
            </h4>
            <button
                onClick={() => {
                    setEditingCliente(visita.cliente);
                    setNuevoNombre(visita.cliente.nombre);
                }}
                className="text-gray-400 hover:text-emerald-600 transition-all shrink-0 p-0.5 rounded"
                title="Editar nombre"
            >
                <Edit2 size={12} />
            </button>
            {visita.is_invitado && (
                <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded-full border border-emerald-200" title="Cliente Invitado">
                    <Gift size={10} />
                    <span className="text-[7px] font-black uppercase tracking-widest">Invitado</span>
                </div>
            )}
            {(visita.consumos_pendientes_count ?? 0) > 0 && (
                <div className="flex items-center gap-1 px-2 py-0.5 bg-amber-500 rounded-full animate-bounce" title="Bebida en preparación">
                    <GlassWater size={12} className="text-white" />
                    <span className="text-[8px] font-black text-white">{visita.consumos_pendientes_count}</span>
                </div>
            )}
        </div>
        <p className="text-emerald-600 text-[8px] font-black uppercase tracking-widest mt-1">Activo</p>
    </div>

    {/* 3. Botones de Gestión en Header */}
    <div className="flex gap-2 shrink-0">
        <button
            onClick={(e) => {
                e.stopPropagation();
                openManageLlaves(visita);
            }}
            className="w-8 h-8 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-xl border border-emerald-200 transition-all flex items-center justify-center active:scale-90"
            title="Gestionar Llaves"
        >
            <Sliders size={14} />
        </button>

        <button
            onClick={(e) => {
                e.stopPropagation();
                setVisitaToDelete(visita);
            }}
            disabled={deletingId === visita.id}
            className="w-8 h-8 bg-rose-50 hover:bg-rose-100 text-rose-500 rounded-xl border border-rose-200 transition-all flex items-center justify-center disabled:opacity-50 active:scale-90"
            title="Eliminar Visita"
        >
            <Trash2 size={14} />
        </button>
    </div>
</div>
```

### Detalles clave de la cabecera:
- **Badge de Llave:** Tamaño exacto `w-14 h-14` (56x56 px), `rounded-2xl`, con texto `text-xl font-black tracking-tighter`. Si no hay llaves muestra `'S/L'` con fondo gris `bg-gray-100 text-gray-400`.
- **Dot Activo Flotante:** Posicionado en `-bottom-1 -right-1`, diámetro `w-5 h-5` (20px), fondo `bg-emerald-500`, borde `border-2 border-white`. En su centro contiene un pulso luminoso `<div className="w-1 h-1 bg-white rounded-full animate-ping"></div>`.
- **Nombre de Cliente:** `text-base font-black text-gray-900 tracking-tight truncate leading-tight`.
- **Botón Edit2:** Icono de tamaño `size={12}`, color `text-gray-400 hover:text-emerald-600`.
- **Badge Invitado:** Píldora ultra-compacta `px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded-full border border-emerald-200`, icono `Gift size={10}`, texto `text-[7px] font-black uppercase tracking-widest`.
- **Badge Consumos Pendientes (Bar/Cocina):** Píldora `bg-amber-500 rounded-full animate-bounce px-2 py-0.5`, icono `GlassWater size={12} className="text-white"`, texto `text-[8px] font-black text-white`.
- **Texto de Estado:** `text-emerald-600 text-[8px] font-black uppercase tracking-widest mt-1`.
- **Botones de Gestión:** Ambos son cuadrados compactos de `w-8 h-8` (32x32 px) con `rounded-xl`:
  - Sliders (Llaves / Ajustes): `bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100`, icono `Sliders size={14}`.
  - Trash (Eliminar): `bg-rose-50 text-rose-500 border-rose-200 hover:bg-rose-100`, icono `Trash2 size={14}`, `disabled:opacity-50`. Ambos tienen `active:scale-90`.

---

## 4. Panel de Datos (Tiempo, Balance y Total Personas)

Panel interior grisáceo que agrupa las tres métricas esenciales de la cuenta:

```tsx
<div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
    {/* Tiempo en Sala */}
    <div className="space-y-1">
        <p className="text-[8px] font-black uppercase tracking-widest text-gray-500">Tiempo</p>
        <div className="flex items-center gap-2">
            <Clock size={14} className="text-emerald-500" />
            <span className="text-sm font-black tracking-tight text-gray-900">
                {calcularTiempo(visita.fecha_entrada)}
            </span>
        </div>
    </div>

    {/* Balance / Saldo Pendiente */}
    <div className="space-y-1">
        <p className="text-[8px] font-black uppercase tracking-widest text-gray-500">Balance</p>
        <div className="flex items-center gap-2">
            <CreditCard size={14} className="text-emerald-600" />
            <span className="text-sm font-black tracking-tight text-emerald-900">
                S/ {Math.max(0, parseFloat((visita.consumos_sum_subtotal || 0).toString()) - parseFloat((visita.pagos_sum_monto_total || 0).toString())).toFixed(2)}
            </span>
        </div>
    </div>

    {/* Total Personas (Desglose Adultos / Niños) */}
    <div className="col-span-2 pt-2 border-t border-gray-200 flex items-center justify-between">
        <p className="text-[8px] font-black uppercase tracking-widest text-gray-500">Total Personas</p>
        <div className="flex items-center gap-2">
            <Users size={12} className="text-gray-400" />
            <span className="text-[10px] font-black text-gray-700">
                {visita.cantidad_adultos + visita.cantidad_ninos} ({visita.cantidad_adultos} A / {visita.cantidad_ninos} N)
            </span>
        </div>
    </div>
</div>
```

### Características del Panel:
- **Contenedor:** `bg-gray-50 p-4 rounded-2xl border border-gray-100`.
- **Labels:** `text-[8px] font-black uppercase tracking-widest text-gray-500`.
- **Iconos:**
  - `Clock`: `size={14} className="text-emerald-500"`.
  - `CreditCard`: `size={14} className="text-emerald-600"`.
  - `Users`: `size={12} className="text-gray-400"`.
- **Valores numéricos:** `text-sm font-black tracking-tight` (Tiempo en `text-gray-900`, Balance en `text-emerald-900`).
- **Separador inferior:** `col-span-2 pt-2 border-t border-gray-200` con `text-[10px] font-black text-gray-700`.

---

## 5. Steppers Directos para Adulto y Niño

Los steppers permiten incrementar o decrementar personas sin abrir un modal. Tienen una separación y diseño en bloque dividido:

```tsx
<div className="grid grid-cols-2 gap-4 mt-2">
    {/* Stepper ADULTO */}
    <div className="flex bg-gray-50 rounded-2xl overflow-hidden border border-emerald-200 shadow-sm">
        <button
            onClick={() => handleQuitarPersona(visita.id, 'adulto')}
            disabled={actionLoading === visita.id}
            className="w-12 h-12 flex items-center justify-center bg-rose-50 text-rose-500 hover:bg-rose-100 transition-all disabled:opacity-30 border-r border-emerald-200"
            title="Restar Adulto"
        >
            <Minus size={18} strokeWidth={3} />
        </button>
        <button
            onClick={() => handleAgregarPersona(visita.id, 'adulto')}
            disabled={actionLoading === visita.id}
            className="flex-1 h-12 font-black uppercase text-[10px] tracking-[0.1em] text-emerald-700 hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
        >
            <UserPlus size={18} strokeWidth={2.5} />
            <span>Adulto</span>
        </button>
    </div>

    {/* Stepper NIÑO */}
    <div className="flex bg-gray-50 rounded-2xl overflow-hidden border border-emerald-200 shadow-sm">
        <button
            onClick={() => handleQuitarPersona(visita.id, 'nino')}
            disabled={actionLoading === visita.id}
            className="w-12 h-12 flex items-center justify-center bg-rose-50 text-rose-500 hover:bg-rose-100 transition-all disabled:opacity-30 border-r border-emerald-200"
            title="Restar Niño"
        >
            <Minus size={18} strokeWidth={3} />
        </button>
        <button
            onClick={() => handleAgregarPersona(visita.id, 'nino')}
            disabled={actionLoading === visita.id}
            className="flex-1 h-12 font-black uppercase text-[10px] tracking-[0.1em] text-emerald-700 hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
        >
            <UserPlus size={18} strokeWidth={2.5} />
            <span>Niño</span>
        </button>
    </div>
</div>
```

### Características de los Steppers:
- **Grilla:** `grid grid-cols-2 gap-4 mt-2`.
- **Caja de Stepper:** `flex bg-gray-50 rounded-2xl overflow-hidden border border-emerald-200 shadow-sm`.
- **Botón Restar (-):**
  - Dimensiones: `w-12 h-12` (48x48 px).
  - Colores: `bg-rose-50 text-rose-500 hover:bg-rose-100 border-r border-emerald-200`.
  - Icono: `<Minus size={18} strokeWidth={3} />`.
- **Botón Sumar (+):**
  - Dimensiones: `flex-1 h-12` (ocupa el resto del ancho, altura 48px).
  - Colores: `text-emerald-700 hover:bg-emerald-100`.
  - Tipografía: `font-black uppercase text-[10px] tracking-[0.1em]`.
  - Icono: `<UserPlus size={18} strokeWidth={2.5} />`.

---

## 6. Botones de Acción Inferiores (Consumo y Cobrar)

Los dos botones primarios de acción se ubican en la parte inferior de la tarjeta:

```tsx
<div className="flex gap-3">
    {/* Botón Consumo */}
    <button
        onClick={(e) => {
            e.stopPropagation();
            setVisitaParaConsumo(visita);
        }}
        className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 h-11 rounded-xl font-black uppercase text-[9px] tracking-widest border border-emerald-200 transition-all flex items-center justify-center gap-2"
    >
        <Plus size={16} />
        Consumo
    </button>

    {/* Botón Cobrar */}
    <button
        onClick={(e) => {
            e.stopPropagation();
            setVisitaSeleccionada(visita);
        }}
        className="flex-[1.5] h-11 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest"
    >
        COBRAR
        <ChevronRight size={18} />
    </button>
</div>
```

### Características de las Acciones Inferiores:
- **Altura común:** `h-11` (44px) con `rounded-xl`.
- **Proporción de ancho:** `flex-1` para Consumo vs `flex-[1.5]` para Cobrar (mayor peso visual para la acción de cobro).
- **Consumo:** Fondo verde claro `bg-emerald-50`, borde `border-emerald-200`, texto verde oscuro `text-emerald-700`, texto en `text-[9px] font-black uppercase tracking-widest`, icono `Plus size={16}`.
- **Cobrar:** Fondo verde sólido `bg-emerald-600 hover:bg-emerald-700`, texto blanco `text-white`, `shadow-sm active:scale-95`, texto `COBRAR` en `text-[10px] font-black uppercase tracking-widest`, icono `ChevronRight size={18}`.

---

## 7. Comparativa de Discrepancias: Panamericana vs `sistema_s`

A continuación se resumen las diferencias exactas encontradas entre el diseño original de Panamericana y lo que estaba configurado en `ActiveAccountsPage.tsx` de `sistema_s`:

| Elemento | Panamericana Original (`VisitasActivas.tsx`) | `sistema_s` Previo (`ActiveAccountsPage.tsx`) | Acción Requerida |
| :--- | :--- | :--- | :--- |
| **Radio de la tarjeta** | `rounded-[2.5rem]` (40px) | `rounded-3xl` (24px) | Cambiar a `rounded-[2.5rem]` |
| **Padding de la tarjeta** | `p-6` (24px) | `p-5` (20px) | Ajustar a `p-6` |
| **Borde de la tarjeta** | `border-2 border-emerald-200 hover:border-emerald-400` | `border-2 border-emerald-300/80` | Usar `border-emerald-200 hover:border-emerald-400` |
| **Sombras de tarjeta** | `shadow-xl shadow-emerald-900/5 hover:shadow-2xl hover:shadow-emerald-900/10` | `shadow-sm hover:shadow-xl` | Aplicar sombras tintadas `shadow-emerald-900/5` y `/10` |
| **Squircle de Llave** | `w-14 h-14 rounded-2xl bg-emerald-600 text-white border-emerald-500` con `text-xl font-black` | `w-14 h-14 bg-[#0D8A58] text-2xl` | Asegurar `text-xl` y `border-emerald-500` |
| **Dot Activo de Llave** | `w-5 h-5 bg-emerald-500 border-2 border-white flex items-center justify-center` con `<div className="w-1 h-1 bg-white rounded-full animate-ping">` | Span estático sin `animate-ping` | Agregar el círculo interior blanco con `animate-ping` |
| **Botón Editar Nombre** | `<Edit2 size={12} />` | `<Pencil className="w-3.5 h-3.5" />` | Alinear con `Edit2 size={12}` |
| **Badge Bebidas/Cocina** | Badge ámbar con `GlassWater size={12}` y `animate-bounce` | Ausente en card | Incorporar si hay consumos pendientes |
| **Botones Gestión Header** | `w-8 h-8 rounded-xl` con `Sliders size={14}` y `Trash2 size={14}` | `w-10 h-10` con `SlidersHorizontal w-4 h-4` | Ajustar a `w-8 h-8 rounded-xl` con `Sliders size={14}` |
| **Panel de Métricas** | `bg-gray-50 border-gray-100 p-4 rounded-2xl` con `text-[8px] font-black uppercase tracking-widest` | `bg-[#F8FAFC]` con textos variados | Unificar labels a `text-[8px] font-black uppercase tracking-widest text-gray-500` |
| **Fila Total Personas** | `border-t border-gray-200 pt-2` con `Users size={12}` y `text-[10px]` | Separador `border-slate-200/80` y `text-xs` | Ajustar a `pt-2 border-t border-gray-200` y `Users size={12}` |
| **Contenedor Steppers** | `bg-gray-50 rounded-2xl border border-emerald-200` | `bg-white dark:bg-neutral-800` | Usar `bg-gray-50 border border-emerald-200 rounded-2xl` |
| **Botones Acciones Inferiores** | `h-11 rounded-xl`, `flex-1` Consumo y `flex-[1.5]` Cobrar | `h-12 rounded-2xl`, `flex-1` vs `flex-[1.2]` | Ajustar a `h-11 rounded-xl` y proporción `flex-1` / `flex-[1.5]` |

---

## 8. Conclusión para el Agente Desarrollador

El agente desarrollador puede aplicar directamente las clases y estructura documentadas arriba en `CuentaCard` dentro de `C:\xampp\htdocs\sistema_s\frontend\src\pages\ActiveAccountsPage.tsx`, manteniendo la compatibilidad con el modo oscuro (`dark:...`) y la lógica de backend de `sistema_s` (timers, roles cocina/admin, etc.), logrando que la tarjeta sea visualmente idéntica al estándar de **Sauna Panamericana**.
