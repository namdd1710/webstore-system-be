# Catalog API (BE-B2)

The catalog uses the existing MongoDB connection from `MONGODB_URI`. No Docker,
Redis, or extra database service is needed. Feature code follows the existing
`domain/`, `application/`, `infrastructure/`, and `presentation/http/` module layout.

## Run and seed

1. Install dependencies with `npm ci`.
2. Configure `.env` as described in the main README: existing `MONGODB_URI`, JWT
   secrets, and the seed admin configuration.
3. Run `npm run seed` to build and seed auth plus the demo catalog.
4. Run `npm run dev` (or `npm run build` followed by `npm start`).
5. Open `http://localhost:4000/api/docs` for Swagger, including request and response schemas.

Ordinary API startup seeds auth/RBAC only. Demo catalog seeding is explicit through
`npm run seed`. It uses unique slugs and media keys with `$setOnInsert`; repeated
runs preserve edits, publication status, soft deletes, and credentials.

| Category slug | Theme slug           | Price (VND) | Featured |
| ------------- | -------------------- | ----------- | -------- |
| `ecommerce`   | `minimal-store`      | 2,500,000   | Yes      |
| `ecommerce`   | `artisan-shop`       | 3,200,000   | No       |
| `business`    | `studio-business`    | 1,800,000   | Yes      |
| `portfolio`   | `creative-portfolio` | 1,500,000   | No       |

New demo themes are published and use the `responsive` tag. Each has URL metadata
for a `placehold.co` thumbnail/gallery image and an internal demo URL such as
`/xem-truoc/minimal-store`. These are catalog records; preview pages belong to the
frontend. No frontend files are changed by this worker.

## Endpoints

All paths are relative to `/api/v1`.

| Method | Path                        | Permission        |
| ------ | --------------------------- | ----------------- |
| GET    | `/themes`                   | Public            |
| GET    | `/themes/:slug`             | Public            |
| GET    | `/themes/:slug/related`     | Public            |
| GET    | `/categories`               | Public            |
| GET    | `/admin/themes`             | `theme:read`      |
| GET    | `/admin/themes/:id`         | `theme:read`      |
| POST   | `/admin/themes`             | `theme:create`    |
| PATCH  | `/admin/themes/:id`         | `theme:update`    |
| DELETE | `/admin/themes/:id`         | `theme:delete`    |
| POST   | `/admin/themes/:id/publish` | `theme:publish`   |
| GET    | `/admin/categories`         | `category:manage` |
| GET    | `/admin/categories/:id`     | `category:manage` |
| POST   | `/admin/categories`         | `category:manage` |
| PATCH  | `/admin/categories/:id`     | `category:manage` |
| DELETE | `/admin/categories/:id`     | `category:manage` |
| POST   | `/admin/media/upload`       | `media:manage`    |

Admin controllers require `JwtGuard` and `PermissionGuard`. Log in through
`POST /auth/login`, then send `Authorization: Bearer <accessToken>`.
Super Admin retains the existing RBAC bypass. All successful admin mutations
record audit entries with actor, changes, IP, and user agent.

## Theme list contract

Public and admin lists return:

```json
{
  "items": [],
  "pagination": { "page": 1, "limit": 12, "total": 0, "totalPages": 0 }
}
```

| Query                  | Behavior                                                                       |
| ---------------------- | ------------------------------------------------------------------------------ |
| `page`                 | Positive integer; default `1`                                                  |
| `limit`                | Integer `1`–`100`; default `12`                                                |
| `search`               | MongoDB `$text` over `name`, `shortDescription`, `seo.title`                   |
| `categoryId`, `tagId`  | ObjectId filter                                                                |
| `minPrice`, `maxPrice` | Inclusive bounds on `price`; nonnegative; min must not exceed max              |
| `isFeatured`           | Strict `true` or `false`                                                       |
| `techStack`            | Comma-separated or repeated values; matches any supplied value                 |
| `sort`                 | `newest` (default), `oldest`, `price_asc`, `price_desc`, `popular`, `featured` |
| `status`               | Admin filter: `draft`, `published`, `archived`                                 |
| `includeDeleted`       | Admin list only: `true` includes soft-deleted records                          |

Example: `GET /api/v1/themes?search=store&isFeatured=true&sort=price_asc&page=1&limit=12`.
Use category/tag ObjectIds from seeded data when filtering by those fields.
Public queries always enforce `status=published` and `deletedAt=null`, including
when callers supply `status` or `includeDeleted`. Public detail and related
requests return 404 for hidden themes. Related results share a category, exclude
the source theme, and return at most four published, nondeleted themes.

## Writes and references

Minimal theme creation body:

```json
{ "name": "My Theme", "slug": "my-theme", "price": 2000000 }
```

Themes default to `draft`. Create/update can set `draft` or `archived`; publishing
uses the separate endpoint and sets `publishedAt`. Repeating publish on an already
published theme preserves that date. `stats`, actor IDs, timestamps, and
`deletedAt` are server controlled. DELETE sets `deletedAt` and returns 204.
Deleted themes cannot be read by admin detail, edited, or published; admin lists
can still inspect them with `includeDeleted=true`.

Theme category/tag references must exist. `thumbnail`, `gallery`, and `seo.ogImage`
accept image media ObjectId strings on create/update; `fileId` references file
media. Public list/detail/related and admin responses that return themes resolve
the image references to the existing media response objects, including `_id`,
`url`, `type`, `mimeType`, `size`, and filename/storage metadata. Null or missing
thumbnail/OG image references return `null`; missing gallery media are omitted
while preserving the remaining order. Media are fetched in one batch per theme
result set. `fileId`, category/tag IDs, and actor IDs remain strings.

For example, the seeded `GET /themes` items and `GET /themes/minimal-store`
include these image fields (media objects abbreviated):

```json
{
  "thumbnail": {
    "_id": "507f1f77bcf86cd799439011",
    "url": "https://placehold.co/1200x800/jpeg?text=Minimal%20Store",
    "type": "image",
    "mimeType": "image/jpeg",
    "size": 0
  },
  "gallery": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "url": "https://placehold.co/1200x800/jpeg?text=Minimal%20Store",
      "type": "image",
      "mimeType": "image/jpeg",
      "size": 0
    }
  ],
  "seo": {
    "title": "Minimal Store",
    "ogImage": {
      "_id": "507f1f77bcf86cd799439011",
      "url": "https://placehold.co/1200x800/jpeg?text=Minimal%20Store",
      "type": "image",
      "mimeType": "image/jpeg",
      "size": 0
    }
  }
}
```

`licenseTypes`, `fileId`, `currentVersion`, and rating counters keep the brief's
fields ready for future use.

Categories use `status: active|inactive` (the brief does not enumerate category
statuses). Public categories include active entries and sort by `order`, then
`name`. `themeCount` counts published, nondeleted themes and is refreshed on theme
publication, category/tag changes, archival, and soft deletion. Parent references
must exist and cannot create a cycle. A category with children or references from
nondeleted themes cannot be deleted (409); reassign those first. Duplicate slugs
return 409; invalid inputs/references return 400.

## Media upload

`POST /admin/media/upload` accepts a multipart `file` when all optional R2 settings
in [.env.example](../.env.example) are filled in. The optional `type` form field is
`image|file`; it defaults to `image` for image MIME types and `file` otherwise.
The server derives the original name, MIME type, and size from the file, generates
a unique storage key, sends the bytes to R2, and stores the public URL. Metadata
and an audit entry are saved after the upload succeeds.

```sh
curl -X POST http://localhost:4000/api/v1/admin/media/upload \
  -H "Authorization: Bearer <accessToken>" \
  -F "file=@my-theme.webp;type=image/webp" \
  -F "type=image"
```

Missing or partial R2 settings keep the JSON metadata stub available and never
cause storage requests or block startup. In this mode, send JSON, for example:

```json
{
  "filename": "my-theme.webp",
  "originalName": "My Theme.webp",
  "mimeType": "image/webp",
  "size": 184320,
  "url": "https://cdn.example.com/my-theme.webp",
  "key": "themes/my-theme.webp",
  "provider": "r2",
  "type": "image"
}
```

This registers metadata for an existing URL or absolute local URL path such as
`/uploads/my-theme.webp`. The stub does not transfer, fetch, inspect, or serve file
bytes. `provider` stays `r2|s3` to match the brief and defaults to `r2`; it describes
the intended storage destination. Multipart files require complete R2 settings;
with complete settings, a multipart file is required.

Images accept declared MIME types JPEG, PNG, GIF, WebP, and AVIF up to 10 MB.
Files are limited to 100 MB. The response contains the media ObjectId for use in
theme fields.

## Verification

- `npm run typecheck`
- `npm test`
- `npm run lint`
- `npm run build`

Vitest runs without a database and covers list selectors and BSON casting,
pagination, public visibility, soft-delete/publish mutation predicates,
publication auditing/idempotency, input validation, permission slugs, and schema
defaults/indexes. Theme media coverage checks batched URL resolution, seeded URLs,
null/missing references, gallery order, admin responses, and ObjectId writes.
The existing B1 auth/RBAC tests remain included.

Development validation also exercised 34 live HTTP/seed/Swagger checks against the
configured MongoDB, including actual text search, draft/public transitions, 401/403
guards, category counts/cycle checks, soft-delete exclusion, and two idempotent
seed reruns. Temporary fixture records were cleaned up; the demo seed remains.
