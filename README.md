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

1. Run `npm ci` (or `npm install` when changing dependencies).
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to the **existing** MongoDB instance. Plain `mongodb://127.0.0.1:27017/webstore` is supported. No replica set, Docker, or Redis is required.
3. Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to different random values of at least 32 characters. Generate each with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
4. Set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME`, and optionally `SEED_ADMIN_PASSWORD`.
5. Run `npm run dev`.

The API listens at `http://localhost:4000/api/v1`. Swagger is available at `http://localhost:4000/api/docs`.

`API_PORT` defaults to `4000`. Set `API_CORS_ORIGIN` to the frontend origin; credentialed cookie requests are enabled for that origin. The frontend should use `http://localhost:4000/api/v1` as the API base URL, keep access tokens in memory, and include `credentials: 'include'` on login, refresh, and logout requests. Use the same hostname consistently for the API and frontend during local development.

Compilation preserves the output directory so the dev server can start even when previously generated Windows files cannot be deleted. All source files are still typechecked and emitted by the Nest compiler. Use a fresh checkout/output directory for deployment builds.

## Seed and credentials

Startup seeds the 20 permissions, `super_admin`, `admin`, and `editor` roles, and the public `siteName`, `hotline`, and `email` settings. Seeds preserve edited settings and ensure schema indexes exist. `npm run seed` runs auth/settings seeding plus the demo catalog without starting an HTTP server. It connects using `.env` and requires the same JWT configuration as the app.

The default seed email is `admin@webstore.local` and name is `Super Admin`. There is **no shared default password**: leave `SEED_ADMIN_PASSWORD` blank to generate a random password, printed once when the account is created. To choose the initial password, set an explicit value of at least 12 characters and at most 72 UTF-8 bytes. Passwords use bcrypt cost 12. `.env` is ignored by Git.

Repeated seeding preserves existing credentials and admin/editor permission assignments. It does not create another account when a super admin already exists. An existing non-super-admin account with the configured seed email is never promoted silently. Changing seed environment variables does not reset an existing password. Super Admin retains all permission references and bypasses permission checks.

## Auth and RBAC endpoints

Every path below is relative to `/api/v1`.

| Method | Path                 | Authentication / permission                                  |
| ------ | -------------------- | ------------------------------------------------------------ |
| POST   | `/auth/login`        | Public; JSON `{ email, password }`                           |
| POST   | `/auth/refresh`      | `refresh_token` cookie                                       |
| POST   | `/auth/logout`       | Bearer access JWT; revokes the current refresh cookie        |
| GET    | `/admin/me`          | Bearer access JWT                                            |
| GET    | `/admin/permissions` | `role:manage`; sorted by group and order                     |
| GET    | `/admin/roles`       | `role:manage`                                                |
| GET    | `/admin/roles/:id`   | `role:manage`                                                |
| POST   | `/admin/roles`       | `role:manage`; `{ name, slug, description?, permissionIds }` |
| PATCH  | `/admin/roles/:id`   | `role:manage`; partial role fields                           |
| DELETE | `/admin/roles/:id`   | `role:manage`; 204 on success                                |
| GET    | `/health`            | Public                                                       |

Login and refresh return `{ accessToken, tokenType: 'Bearer', expiresIn: 900, user }`. The user profile includes `roles` (slugs) and the union of all assigned roles' permission slugs. Password hashes and refresh tokens are excluded from JSON responses. Send the access token as `Authorization: Bearer <accessToken>`.

Access JWTs last 15 minutes. Refresh JWTs last 7 days and are stored only as SHA-256 hashes in `refresh_tokens`, with an expiry TTL index. Each refresh atomically consumes the old token and sets a new one; replayed, revoked, expired, and banned-user sessions are rejected. Logout clears the cookie. The cookie is httpOnly, `SameSite=Lax`, and scoped to `/api/v1/auth`. Production always enables `Secure`; cross-site HTTPS frontends can set `AUTH_COOKIE_SAME_SITE=none` and `AUTH_COOKIE_SECURE=true`.

Role responses populate `permissionIds` with permission documents for the permission matrix; writes accept permission ObjectIds. All default roles have `isSystem: true` and cannot be deleted. System slugs and Super Admin permissions cannot be changed through these APIs. Custom roles must be unassigned before deletion. Permission changes revoke affected users' refresh tokens and require them to log in again; existing access tokens expire within 15 minutes. Auth and role mutations record audit entries without credential or token values.

## Catalog

Themes, categories, tags, and media now use the brief's schema fields and indexes.
Public APIs list/search/filter published themes, fetch theme detail and related
themes, and list active categories. Admin CRUD and publishing require JWT and the
corresponding permission slugs; theme deletion uses `deletedAt`.

Run `npm run seed` to add three categories and four published demo themes:
`minimal-store`, `artisan-shop`, `studio-business`, and `creative-portfolio`.
Reruns preserve edits and soft deletes. Ordinary startup does not add demo content.
Media upload sends multipart files to R2 when configured, and otherwise registers
local/URL metadata through JSON. See [the catalog API guide](docs/catalog.md) for endpoints, filters,
payload examples, seed data, behavior, and verification details. Swagger at
`/api/docs` includes the catalog request and response schemas.

## Leads and administration

Order and contact submission, admin lead/contact management, settings, audit-log
listing, and dashboard counts are implemented. See [the leads and admin API
guide](docs/leads-and-admin.md) for endpoints, permission slugs, payloads, seed
settings, and status transitions. Swagger includes all new schemas and routes.
Login uses an in-memory 5/minute/IP limit; order submission uses 3/hour/IP.
Both forms accept an optional `recaptchaToken` without requiring or verifying it
in local development. Email notifications are console log stubs.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

Vitest covers catalog filters, pagination, public soft-delete exclusion, publish behavior, catalog and lead input/permission/schema contracts, code generation, rate limits, lead status transitions and audit entries, settings privacy, seed idempotency and credential preservation, role permission changes, refresh revocation calls, the permission guard, Super Admin bypass, BSON reference casting, and optional R2 media upload with its JSON fallback. Unit tests do not require MongoDB or R2 credentials.
