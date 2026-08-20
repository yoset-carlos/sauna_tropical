# Módulo 04 — Nuevo ingreso

## Objetivo

Registrar un grupo rápidamente sin obligar a completar datos que no existen.

## Actor

Recepción o Administrador. Cocina no accede.

## Estructura recomendada

Una sola pantalla con secciones visibles, no un wizard rígido:

1. Cliente.
2. Personas.
3. Llaves.
4. Consumos iniciales, opcional.
5. Pago inicial, cerrado por defecto.
6. Resumen y `Registrar ingreso`.

## Cliente

- DNI opcional de 8 dígitos.
- Primero buscar localmente; luego API externa.
- No bloquear el resto mientras responde.
- Si falla o es menor sin resultado, habilitar nombre manual.
- Cuenta activa existente: bloquear duplicación y ofrecer abrirla.

## Personas

- Categorías desde API, no listas hardcodeadas.
- Las más usadas primero.
- Adulto puede iniciar en 1 si se confirma mediante pruebas de uso; debe poder volver a 0.
- Contadores accesibles y totales actualizados.

## Llaves

- Entrada numérica manual.
- No inferir por cantidad de personas.
- Valor inicial puede ser 1 como ayuda, nunca regla.

## Pago inicial

- Opcional y visualmente secundario.
- Al activarlo, mostrar Efectivo, Yape o Mixto.
- Requiere caja abierta; si no existe, ofrecer abrirla en contexto.
- Registra pago sin finalizar la cuenta.

## Criterios de aceptación

- Se registra sin DNI.
- Se continúa si falla el proveedor de DNI.
- Categorías nuevas aparecen sin cambiar la pantalla.
- Llaves se ingresan manualmente.
- Pago inicial se refleja luego como pagado.
- Navegación por teclado permite completar el flujo.

