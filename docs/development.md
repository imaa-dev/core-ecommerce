# Desarrollo

Documento basado en los scripts y archivos de configuración presentes en el
repositorio. Los comandos listados existen tal cual en los `package.json`
indicados.

## Requisitos

- Node.js `>= 22.22.0` (`engines` en los `package.json`; el entorno verificado
  tenía Node v26.13.1).
- pnpm `12.21.0` (`packageManager`).
- PostgreSQL 16 (`compose.dev.yml`).

## PostgreSQL de desarrollo

```bash
# desde la raíz del repositorio
docker compose -f compose.dev.yml up -d
```

- Servicio `db` (`postgres:16-alpine`) en `127.0.0.1:5432`.
- Requiere `POSTGRES_PASSWORD` definida en `.env` (la raíz ya la tiene; no se
  versiona).

## Backend (`medusa-store/apps/backend`)

Scripts declarados:

```bash
pnpm run build                         # medusa build
pnpm run start                         # medusa start
pnpm run dev                           # medusa develop (http://localhost:9000, admin /app)
pnpm run lint                          # medusa lint
pnpm run test:unit                     # Jest unit
pnpm run test:integration:modules      # Jest modules
pnpm run test:integration:http         # Jest http
```

Comandos de base de datos (CLI `medusa`):

```bash
pnpm exec medusa db:migrate
pnpm exec medusa db:generate <module-name>
pnpm exec medusa user -e admin@test.com -p <password>
```

Seed de datos base: `src/migration-scripts/initial-data-seed.ts`.

Seed de catálogo demo (50 productos):

```bash
pnpm exec medusa exec ./src/scripts/seed-demo-products.ts
```

Variables de entorno: copiar `apps/backend/.env.template` a
`apps/backend/.env`. Variables declaradas en el template:

- `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS`
- `REDIS_URL`
- `JWT_SECRET`, `COOKIE_SECRET`
- `DATABASE_URL`, `DB_NAME`

`medusa-config.ts` consume `DATABASE_URL`, los tres `*_CORS`, `JWT_SECRET` y
`COOKIE_SECRET`. `REDIS_URL` y `DB_NAME` figuran en el template pero no se
referencian en `medusa-config.ts`.

## Storefront (`medusa-store/apps/storefront`)

Scripts declarados:

```bash
pnpm run dev        # next dev --turbopack -p 8000
pnpm run build      # next build
pnpm run start      # next start -p 8000
pnpm run lint       # next lint
pnpm run analyze    # ANALYZE=true next build
```

Variables: copiar `.env.local` (no versionado). Requerida:
`NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`; el arranque aborta si falta
(`check-env-variables.js`).

## Raíz del monorepo (`medusa-store`)

Scripts declarados en `medusa-store/package.json` (delegan en Turborepo):

```bash
pnpm run dev              # turbo dev
pnpm run build            # turbo build
pnpm run start            # turbo start
pnpm run lint             # turbo lint
pnpm run test             # turbo test
pnpm run backend:seed     # turbo seed --filter=@dtc/backend
pnpm run backend:dev      # turbo dev --filter=@dtc/backend
pnpm run storefront:dev   # turbo dev --filter=@dtc/storefront
```

## Tests

- Solo el backend tiene suite de tests (`jest.config.js`).
- Tipos (`TEST_TYPE`):
  - `unit` → `**/src/**/__tests__/**/*.unit.spec.[jt]s`
  - `integration:modules` → `**/src/modules/*/__tests__/**/*.[jt]s`
  - `integration:http` → `**/integration-tests/http/*.spec.[jt]s`
- Los tests de integración requieren PostgreSQL accesible.
- El storefront no declara suite de tests.

## Estilo de código

- Backend: `eslint.config.ts` con `@medusajs/eslint-plugin` recommended. Reglas:
  sin punto y coma, comillas dobles, indentación de 2 espacios, archivos
  kebab-case, tipos/Clases PascalCase, columnas DB snake_case.
- Storefront: `.eslintrc.json` extiende `next/core-web-vitals` y
  `next/typescript`; `.prettierrc.json` con `semi: false`.

## Estado de validación del entorno (auditoría)

Observaciones comprobadas durante la auditoría (no bloquean la documentación,
pero afectan a cómo se ejecuta el proyecto):

- `medusa-store/` **no tiene `pnpm-lock.yaml` raíz**; existen lockfiles
  independientes en `apps/backend/pnpm-lock.yaml` y
  `apps/storefront/pnpm-lock.yaml`.
- El binario `turbo` **no está enlazado** en `medusa-store/node_modules/.bin/`,
  por lo que los scripts de raíz que invocan Turborepo pueden fallar hasta
  instalar dependencias del workspace raíz con `pnpm install` (no ejecutado en
  esta fase).
- La tarea Turbo `seed` y el script `backend:seed` filtran `@dtc/backend`, pero
  `apps/backend/package.json` **no declara un script `seed`**.
