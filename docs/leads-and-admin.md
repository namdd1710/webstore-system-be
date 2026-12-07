# Lead requests and site administration

All paths below are relative to `/api/v1`. Use the existing MongoDB configured in
`MONGODB_URI`; these modules need no Docker, Redis, or MongoDB replica set.
Swagger request and response schemas are served at `/api/docs`.

## Public endpoints

| Method | Path                | Behavior                                                     |
| ------ | ------------------- | ------------------------------------------------------------ |
| POST   | `/order-requests`   | Creates a lead with status `new`; maximum 3 attempts/hour/IP |
| POST   | `/contact-requests` | Creates a contact request with status `new`                  |
| GET    | `/settings/public`  | Returns `{ siteName, hotline, email }`                       |

Submit an order request:

```json
{
  "customer": {
    "name": "Nguyen Van A",
    "email": "customer@example.com",
    "phone": "+84901234567",
    "company": "Example Co",
    "address": "Ho Chi Minh City",
    "note": "Please call in the afternoon"
  },
  "themeId": "507f1f77bcf86cd799439011",
  "budget": 5000000,
  "timeline": "Within two weeks",
  "message": "I would like this theme customized",
  "source": "theme_detail"
}
```

`customer.name`, `customer.email`, and `customer.phone` are required. `themeId`
is nullable and optional. Alternatively, send optional `themeSlug` (for example,
`"themeSlug": "minimal-store"`) to resolve the theme without its ID. When both
are supplied, they must identify the same published, nondeleted theme; unknown,
unpublished, deleted, or mismatched references return HTTP 400. The server saves
the resolved `themeId` and snapshots `themeName` and `themeSlug`; later catalog
edits or deletion do not change the lead. The server owns code, status, timestamps,
assignment, and admin notes. Source defaults to `theme_detail` with a theme, or
`contact_page` without one; both values can be sent explicitly.

The response is `{ _id, code, status, createdAt }`, with a code such as
`REQ-20261207-0042`. Dates in the code use UTC. The four-digit suffix is randomly
generated, protected by a unique MongoDB index, and retried on collision.

Submit a contact request:

```json
{
  "name": "Nguyen Van A",
  "email": "customer@example.com",
  "phone": "+84901234567",
  "subject": "Website consultation",
  "message": "Please help me choose a theme"
}
```

Name, email, and message are required; phone and subject are optional. The
response is `{ _id, status, createdAt }`.

Both forms accept optional `recaptchaToken`. A missing token is accepted for
local development. Tokens are currently not verified or persisted; reCAPTCHA
verification is an integration stub. New order/contact notifications use console
log stubs; no email provider is called.

Login is limited to 5 attempts/minute/IP. Both login and order limits run before
validation, so invalid submissions count. Exceeding a limit returns HTTP 429 and
`Retry-After` in seconds. Counters use fixed windows in process memory, are
separate for each route/IP, reset on process restart, and are not shared between
API instances. IP comes from Express `request.ip`; the application does not trust
client-supplied forwarding headers by default.

## Admin endpoints

Every admin endpoint requires a bearer access JWT and the listed permission.
Super Admin retains the existing permission guard bypass.

| Method | Path                          | Permission               |
| ------ | ----------------------------- | ------------------------ |
| GET    | `/admin/order-requests`       | `order_request:read`     |
| GET    | `/admin/order-requests/:id`   | `order_request:read`     |
| PATCH  | `/admin/order-requests/:id`   | `order_request:update`   |
| DELETE | `/admin/order-requests/:id`   | `order_request:delete`   |
| GET    | `/admin/contact-requests`     | `contact_request:read`   |
| GET    | `/admin/contact-requests/:id` | `contact_request:read`   |
| PATCH  | `/admin/contact-requests/:id` | `contact_request:update` |
| GET    | `/admin/settings`             | `setting:manage`         |
| PATCH  | `/admin/settings`             | `setting:manage`         |
| GET    | `/admin/audit-logs`           | `audit:read`             |
| GET    | `/admin/dashboard/stats`      | `dashboard:read`         |

Order and contact lists accept `page` (default 1), `limit` (default 20, max 100),
`status`, and `search`. Search matches literal text in customer/contact identity
fields, theme name, order code, or contact subject. Lists return
`{ items, pagination: { page, limit, total, totalPages } }` in newest-first order.

Order PATCH accepts `status`, `adminNote`, and nullable `assignedToId` (an active
admin ObjectId). Empty patches are rejected. The lead flow is:

```text
new -> contacted -> quoted -> converted
```

`new`, `contacted`, and `quoted` can also become `rejected` or `spam`. Converted,
rejected, and spam are terminal states. Each transition to contacted, quoted,
converted, or rejected sets the corresponding `contactedAt`, `quotedAt`,
`convertedAt`, or `rejectedAt`. Repeating the same status preserves timestamps.
Conflicting concurrent status writes return 409 so the admin can reload.

Order changes use audit actions `order_request.status_change`,
`order_request.update`, and `order_request.delete`, with actor, IP, user agent,
and before/after snapshots. Deletion removes the lead and returns 204; its audit
entry retains the snapshot. Public submissions do not create admin audit entries.

Contact PATCH accepts `status` (`new`, `replied`, `closed`, `spam`) and `adminNote`.
It writes a `contact_request.update` audit entry.

## Settings and seed

Startup and `npm run seed` insert the following settings with `$setOnInsert` and
an upsert by unique `key`. Reruns preserve edited values and `updatedBy`.

| Key        | Initial value          | Group    |
| ---------- | ---------------------- | -------- |
| `siteName` | `Webstore`             | `public` |
| `hotline`  | `+84 900 000 000`      | `public` |
| `email`    | `hello@webstore.local` | `public` |

These initial contact details are placeholders for local development. Public
settings are an explicit allowlist of these three keys; adding a setting to group
`public` alone does not expose it. Public values must be strings of at most 500
characters. Admin GET returns setting documents with `_id`, `key`, `value`,
`group`, `updatedBy`, `createdAt`, and `updatedAt`.

PATCH settings with a batch of up to 100 entries:

```json
{
  "settings": [
    { "key": "siteName", "value": "My Webstore", "group": "public" },
    { "key": "hotline", "value": "+84 901 234 567", "group": "public" }
  ]
}
```

Settings upsert by key. Each change sets `updatedBy` and writes a `setting.create`
or `setting.update` audit entry. Duplicate keys in a batch and missing values are
rejected. Custom keys can store JSON values and remain accessible only to admins.

Audit listing accepts `resource`, `action`, `page` (default 1), and `limit`
(default 50, max 100), and returns the same paginated envelope. Dashboard stats
return `{ themes, newLeads, contacts }`: nondeleted themes across all statuses,
order requests with status `new`, and all contact requests.

Admin mutations and audit insertion follow the repository's existing sequential
writes so standalone MongoDB remains supported; they do not use multi-document
transactions. A database failure between a mutation and audit insertion can leave
the mutation committed without its audit entry.

## Run and verify

Set `MONGODB_URI`, JWT secrets, and seed credentials in `.env` as described in the
README, then:

```sh
npm ci
npm run seed
npm run dev
```

`npm run seed` includes the existing catalog seed and the settings seed.
`npm run dev` seeds auth/RBAC and public settings on startup. Swagger is at
`http://localhost:4000/api/docs`; the API base is `http://localhost:4000/api/v1`.

```sh
npm run typecheck
npm test
npm run lint
npm run build
```

Vitest covers code formatting, route/IP rate-limit windows, lead transitions and
audit payloads, theme snapshots, code collision retry, validation, permissions,
settings privacy, seed preservation, and dashboard count filters. Unit tests do
not require a database.
