# AGENTS.md — Reglas generales del repositorio

Reglas globales para cualquier agente de IA (OpenCode u otros) que trabaje en
este repositorio. Las reglas específicas viven en:

- `medusa-store/apps/backend/AGENTS.md` — Medusa v2.
- `medusa-store/apps/storefront/AGENTS.md` — Next.js/React.

Este archivo no duplica esas reglas; fija los principios comunes.

## Mapa real del repositorio

```text
core-ecommerce/
├── README.md                  # Visión de producto "Ecommerce Core"
├── AGENTS.md                  # Este archivo (reglas generales)
├── compose.dev.yml            # PostgreSQL 16 para desarrollo
├── docs/                      # Arquitectura, DB, flujos, envío, pagos, storefront
└── medusa-store/              # Monorepo (Turborepo + pnpm)
    ├── AGENTS.md              # Reglas del starter Medusa (existente)
    ├── package.json           # Scripts raíz vía turbo
    └── apps/
        ├── backend/           # Medusa v2 (@dtc/backend)  :9000, admin /app
        └── storefront/        # Next.js (@dtc/storefront) :8000
```

- Backend real: `medusa-store/apps/backend`.
- Storefront real: `medusa-store/apps/storefront`.
- No mover ni renombrar carpetas.

## Documentación de referencia

Antes de cambios relevantes, leer el documento del área:

- `docs/architecture.md`, `docs/database.md`, `docs/commerce-flows.md`,
  `docs/shipping.md`, `docs/payments.md`, `docs/storefront.md`,
  `docs/development.md`.

## Arquitectura y principios

- Respetar la arquitectura existente; no reemplazarla por otra.
- Priorizar soluciones simples, mantenibles y escalables.
- Evitar duplicación de código y separar responsabilidades.
- Mantener una estructura modular.
- No introducir dependencias innecesarias.
- No realizar refactorizaciones masivas sin autorización.
- Usar las versiones y el package manager detectados (ver abajo).

## Seguridad y protección

- Nunca exponer secretos, tokens, contraseñas ni credenciales.
- No modificar ni imprimir archivos `.env`, `.env.local`,
  `.env.local.backup`; documentar variables en las plantillas existentes
  (`.env.template`, `.env.example` si existiera).
- No eliminar archivos, directorios, volúmenes ni datos.
- No ejecutar migraciones ni operaciones destructivas (drops, resets, `rm`,
  `git push`, `git commit`) sin autorización explícita.
- No desactivar controles de seguridad (reglas de lint, validaciones, auth)
  para “resolver” un error.
- No añadir credenciales ni claves al repositorio.

## Forma de trabajar

- Analizar el código antes de modificarlo; inspeccionar implementaciones reales.
- Revisar dependencias y versiones antes de proponer cambios.
- Identificar el impacto de cada modificación y posibles regresiones.
- Preferir cambios pequeños y controlados.
- No asumir que algo está mal sin comprobarlo en el código.
- No inventar funciones, módulos, variables, rutas ni APIs.
- Consultar documentación oficial cuando falte contexto.
- Mantener compatibilidad con la funcionalidad existente.

## Calidad del código

- TypeScript estricto cuando corresponda; usar los tipos existentes de Medusa
  (`@medusajs/types`) y de Next.
- Código legible, mantenible y sin código muerto ni duplicado.
- Manejo explícito de errores; no usar `catch` vacíos ni ocultar fallos.
- Validar datos externos (entradas de API, formularios, respuestas).
- Evitar `any` salvo justificación concreta.
- No dejar comentarios obsoletos.

## Protocolo de cambios

Antes de implementar:

1. Analizar el requerimiento.
2. Identificar archivos afectados.
3. Revisar dependencias e integraciones.
4. Explicar riesgos y efectos secundarios.
5. Definir una implementación mínima.

Después de implementar:

1. Revisar los cambios realizados.
2. Ejecutar las validaciones disponibles (lint, tests, build según área).
3. Corregir errores introducidos.
4. Informar archivos modificados y resultados.
5. Documentar decisiones relevantes.

## Restricciones

- No cambiar tecnologías o frameworks sin autorización.
- No modificar contratos de API existentes sin evaluar compatibilidad.
- No alterar flujos de checkout, pagos, inventario o pedidos sin analizar
  dependencias.
- No eliminar funcionalidad existente para simplificar una implementación.

## Stack y versiones detectadas

- Medusa `2.21.2`; Next.js `15.5.24`; React `19.0.5` (storefront).
- Node `>=22.22.0` (engines); pnpm `12.21.0` (`packageManager`).
- TypeScript `^5.6.2` (backend) y `^5.3.2` (storefront).
- PostgreSQL 16 (`compose.dev.yml`).

## Comandos globales (desde `medusa-store/`)

```bash
pnpm run dev              # turbo dev (requiere deps del workspace raíz)
pnpm run backend:dev      # backend en :9000
pnpm run storefront:dev   # storefront en :8000
pnpm run build            # turbo build
pnpm run lint             # turbo lint
pnpm run test             # turbo test
```

Si `turbo` no está enlazado (ver `docs/development.md`), usar los comandos por
app descritos en los AGENTS.md de cada aplicación.

## Git

- No sobrescribir cambios ajenos; cambios pequeños y enfocados.
- No force-push.
- No hacer commit salvo petición explícita.
- Revisar `git status`/`git diff` antes de commitear.
