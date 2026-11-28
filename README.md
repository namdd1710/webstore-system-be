# Webstore System BE

Standalone NestJS 10 API for the webstore catalog, admin RBAC, and lead workflows.

Product and data requirements are documented in `docs/webstore-brief.md`. FE and BE are kept as separate Git projects in the local layout.

## Stack

- NestJS 10 and TypeScript
- MongoDB with Mongoose
- JWT, class-validator, and class-transformer
- Swagger at `/api/docs`

## Run locally

Requirements: Node.js 20 or newer, npm, and access to the existing MongoDB instance.

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and development secrets.
2. Run `npm install`.
3. Run `npm run dev`.

The API listens at `http://localhost:4000/api/v1`. Swagger is available at `http://localhost:4000/api/docs`.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm test`

The initial API modules and schemas are scaffolding. Authentication, catalog persistence, RBAC administration, uploads, and lead workflows will be implemented in later phases.
