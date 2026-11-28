# 📋 BRIEF KỸ THUẬT — KHO GIAO DIỆN WEBSITE (SCOPE GỌN, SẴN SÀNG SCALE, RBAC DB-BASED)

> **Mục tiêu:** Trang kho giao diện cho phép khách **xem và trải nghiệm demo không cần đăng nhập**, và **gửi form đặt mua** khi quan tâm. Chỉ admin đăng nhập để quản trị.
>
> **Quy mô hiện tại:** ~10–20 giao diện, 1–3 admin.
>
> **Định hướng scale:** sẵn sàng lên 500+ giao diện, có thanh toán online, có tài khoản khách hàng.
>
> **Điểm nhấn kiến trúc:** Permission được **lưu trong MongoDB** (`permissions` collection), role reference đến permission qua `permissionIds`. API check quyền bằng `slug` của permission. Admin gán permission cho role qua UI. User có permission = **hợp (union)** tất cả permission của tất cả role được gán.

---

## 1. TỔNG QUAN DỰ ÁN

| Hạng mục | Thông tin |
|---|---|
| **Loại sản phẩm** | Catalog giao diện + Form đặt mua (lead capture) |
| **Người dùng** | 2 nhóm: **Khách (không cần đăng nhập)** và **Admin** (đăng nhập) |
| **Mô hình kinh doanh** | Khách xem demo → gửi form → admin liên hệ tư vấn → chốt ngoài hệ thống |
| **Quy mô hiện tại** | 10–20 theme, 1–3 admin |
| **Ràng buộc** | Đã có sẵn MongoDB |
| **Định hướng scale** | Thêm user account, thanh toán online, license tự động — kiến trúc đã sẵn sàng |

---

## 2. TECH STACK

### 2.1. Frontend

| Thành phần | Lựa chọn | Lý do |
|---|---|---|
| **Framework** | **Next.js 15 (App Router)** | SSR/ISR tốt cho SEO, cùng codebase phục vụ route preview `/xem-truoc/[slug]` |
| **Ngôn ngữ** | **TypeScript** | Bắt buộc, chia sẻ type FE/BE |
| **Styling** | **TailwindCSS + shadcn/ui** | Nhanh, đồng bộ design system |
| **State** | **TanStack Query** (server state) + **Zustand** (UI state) | Nhẹ, đủ dùng |
| **Form** | **React Hook Form + Zod** | Form đặt mua + form admin |
| **Editor** | **Tiptap** | Soạn mô tả theme |
| **Charts** | **Recharts** | Dashboard lead |

### 2.2. Backend

| Thành phần | Lựa chọn | Lý do |
|---|---|---|
| **Framework** | **NestJS 10** | Modular, DI mạnh, dễ scale |
| **Ngôn ngữ** | **TypeScript** | Chia sẻ type với FE qua monorepo |
| **ODM** | **Mongoose** | Làm việc với MongoDB có sẵn |
| **Auth** | **JWT (access 15m + refresh 7d)** | Chỉ dùng cho admin |
| **Validation** | **class-validator + class-transformer** | Chuẩn NestJS |
| **Docs API** | **Swagger (OpenAPI 3)** | Tự sinh từ decorator |

### 2.3. Hạ tầng

| Thành phần | Lựa chọn | Ghi chú |
|---|---|---|
| **Database** | **MongoDB (có sẵn)** | Bật **Replica Set** ngay từ đầu |
| **Cache / Rate limit** | **Redis** | Rate limit form + cache permission (khi cần) |
| **File Storage** | **Cloudflare R2** | Ảnh thumbnail, gallery, file ZIP |
| **CDN** | **Cloudflare** (free) | Cache ảnh, chống DDoS |
| **Email** | **Resend / AWS SES** | Thông báo lead mới |
| **Monitoring** | **Sentry** (free tier) | Đủ dùng |
| **CI/CD** | **GitHub Actions + Docker** | |
| **Hosting** | **VPS 2–4GB RAM (Docker Compose)** | ~$10–20/tháng |

### 2.4. Dev tools

- **Monorepo**: **Turborepo + pnpm workspaces**
- **Code quality**: ESLint + Prettier + Husky
- **Testing**: Vitest (unit), Playwright (E2E)

---

## 3. KIẾN TRÚC HỆ THỐNG

### 3.1. Mô hình — **Modular Monolith**
┌─────────────────────────────────────────────────────┐
│ CLOUDFLARE (CDN + WAF) │
└──────────────────────┬──────────────────────────────┘
│
┌──────────────┴──────────────┐
┌───────▼─────────┐ ┌─────────▼──────────┐
│ Next.js (FE) │ REST │ NestJS (BE) │
│ - Public site │◄────────►│ - Auth │
│ - Admin panel │ JWT │ - RBAC │
│ - Preview │ │ - Themes │
│ /xem-truoc │ │ - Order Requests │
│ │ │ - Media │
└─────────────────┘ └────────┬───────────┘
│
┌─────────┴──────────┐
┌──────▼──────┐ ┌──────▼──────┐
│ MongoDB │ │ Redis │
│ (Replica) │ │ (cache+rate)│
└─────────────┘ └─────────────┘
┌─────────────┐
│ R2 / S3 │
└─────────────┘

text

### 3.2. Module backend (NestJS)
apps/api/src/
├── modules/
│ ├── auth/ # Login, refresh
│ ├── admin-users/ # CRUD user admin
│ ├── rbac/ # Roles, permissions, guards
│ ├── themes/ # CRUD theme
│ ├── categories/
│ ├── media/
│ ├── order-requests/ # Form đặt mua
│ ├── contact-requests/
│ ├── settings/
│ └── audit/
├── common/
│ ├── decorators/ # @CurrentUser, @RequirePermissions
│ ├── guards/ # JwtGuard, PermissionGuard
│ ├── interceptors/
│ ├── filters/
│ ├── pipes/
│ └── dto/
├── config/
├── database/
└── main.ts

text

### 3.3. Cấu trúc frontend (Next.js)
apps/web/
├── app/
│ ├── (shop)/ # Public — KHÔNG cần login
│ │ ├── page.tsx
│ │ ├── kho-giao-dien/
│ │ │ ├── page.tsx # Danh sách + filter
│ │ │ └── [slug]/page.tsx # Chi tiết + iframe + form đặt mua
│ │ ├── danh-muc/[slug]/page.tsx
│ │ └── lien-he/page.tsx
│ ├── xem-truoc/
│ │ └── [slug]/
│ │ ├── layout.tsx # KHÔNG header/footer công ty
│ │ └── page.tsx # Render demo
│ ├── (admin)/ # Yêu cầu đăng nhập
│ │ ├── dang-nhap/page.tsx
│ │ └── quan-tri/
│ │ ├── layout.tsx # Sidebar, topbar
│ │ ├── dashboard/page.tsx
│ │ ├── themes/...
│ │ ├── danh-muc/page.tsx
│ │ ├── don-dat-mua/...
│ │ ├── lien-he/page.tsx
│ │ ├── users/...
│ │ ├── roles/... # ⭐ Quản lý role & permission
│ │ └── settings/page.tsx
│ └── layout.tsx
├── components/
│ ├── ui/ # shadcn
│ ├── shop/ # ThemeCard, FilterSidebar, OrderForm
│ ├── admin/ # DataTable, Sidebar, PermissionMatrix
│ └── preview/ # IframePreview, DeviceSwitcher
├── lib/
│ ├── api-client.ts
│ ├── auth.ts # NextAuth (chỉ admin)
│ └── utils.ts
└── middleware.ts # Bảo vệ route /quan-tri/*

text

---

## 4. DATABASE SCHEMA (MongoDB)

> Tất cả collection đều có `createdAt`, `updatedAt` (Mongoose timestamps). Dùng **soft delete** (`deletedAt`) cho `themes`.

### 4.1. `admin_users`

```js
{
  _id: ObjectId,
  email: String,                      // unique
  passwordHash: String,
  name: String,
  avatar: String,
  status: String,                     // active | banned
  roleIds: [ObjectId],                // ref Role
  lastLoginAt: Date,
  createdAt, updatedAt
}
// Index: { email: 1 } unique, { status: 1 }
4.2. permissions ⭐ (lưu trong DB)
js
{
  _id: ObjectId,
  slug: String,                       // "theme:create" — unique, DÙNG ĐỂ CHECK Ở API
  name: String,                       // "Tạo giao diện" — hiển thị UI
  group: String,                      // "theme" | "order_request" | "user" | ...
  description: String,
  isSystem: Boolean,                  // true = không cho xóa (vì code đang dùng)
  order: Number,                      // thứ tự hiển thị trong UI
  createdAt, updatedAt
}
// Index: { slug: 1 } unique
// Index: { group: 1, order: 1 }
Seed dữ liệu permissions:

ts
// seed/permissions.seed.ts
export const PERMISSION_SEED = [
  // Theme
  { slug: 'theme:read',    name: 'Xem giao diện',      group: 'theme', order: 1, isSystem: true },
  { slug: 'theme:create',  name: 'Tạo giao diện',      group: 'theme', order: 2, isSystem: true },
  { slug: 'theme:update',  name: 'Sửa giao diện',      group: 'theme', order: 3, isSystem: true },
  { slug: 'theme:delete',  name: 'Xóa giao diện',      group: 'theme', order: 4, isSystem: true },
  { slug: 'theme:publish', name: 'Publish giao diện',  group: 'theme', order: 5, isSystem: true },
  // Category
  { slug: 'category:manage', name: 'Quản lý danh mục', group: 'category', order: 1, isSystem: true },
  // Media
  { slug: 'media:manage',  name: 'Quản lý file',       group: 'media', order: 1, isSystem: true },
  // Order Request
  { slug: 'order_request:read',   name: 'Xem đơn đặt mua',      group: 'order_request', order: 1, isSystem: true },
  { slug: 'order_request:update', name: 'Cập nhật đơn đặt mua', group: 'order_request', order: 2, isSystem: true },
  { slug: 'order_request:delete', name: 'Xóa đơn đặt mua',      group: 'order_request', order: 3, isSystem: true },
  // Contact
  { slug: 'contact_request:read',   name: 'Xem liên hệ',      group: 'contact_request', order: 1, isSystem: true },
  { slug: 'contact_request:update', name: 'Cập nhật liên hệ', group: 'contact_request', order: 2, isSystem: true },
  // User
  { slug: 'user:read',   name: 'Xem admin user', group: 'user', order: 1, isSystem: true },
  { slug: 'user:create', name: 'Tạo admin user', group: 'user', order: 2, isSystem: true },
  { slug: 'user:update', name: 'Sửa admin user', group: 'user', order: 3, isSystem: true },
  { slug: 'user:delete', name: 'Xóa admin user', group: 'user', order: 4, isSystem: true },
  // Role
  { slug: 'role:manage', name: 'Quản lý role & permission', group: 'role', order: 1, isSystem: true },
  // System
  { slug: 'setting:manage', name: 'Cấu hình hệ thống', group: 'system', order: 1, isSystem: true },
  { slug: 'audit:read',     name: 'Xem audit log',      group: 'system', order: 2, isSystem: true },
  { slug: 'dashboard:read', name: 'Xem dashboard',      group: 'system', order: 3, isSystem: true },
];
4.3. roles (reference đến Permission)
js
{
  _id: ObjectId,
  name: String,                       // "Super Admin", "Admin", "Editor"
  slug: String,                       // unique
  description: String,
  permissionIds: [ObjectId],          // ⭐ ref Permission — KHÔNG lưu slug
  isSystem: Boolean,                  // true = không cho xóa (super_admin)
  createdAt, updatedAt
}
// Index: { slug: 1 } unique
Seed roles:

ts
// seed/roles.seed.ts
const allPerms = await PermissionModel.find({}, '_id slug');
const bySlug = (s: string) => allPerms.find(p => p.slug === s)!._id;

await RoleModel.create([
  {
    name: 'Super Admin',
    slug: 'super_admin',
    description: 'Toàn quyền hệ thống',
    permissionIds: allPerms.map(p => p._id),  // tất cả
    isSystem: true,
  },
  {
    name: 'Admin',
    slug: 'admin',
    description: 'Quản trị viên, không quản lý role & setting hệ thống',
    permissionIds: allPerms
      .filter(p => !['role:manage', 'setting:manage'].includes(p.slug))
      .map(p => p._id),
    isSystem: true,
  },
  {
    name: 'Editor',
    slug: 'editor',
    description: 'Biên tập nội dung giao diện',
    permissionIds: [
      'theme:read', 'theme:create', 'theme:update', 'theme:publish',
      'category:manage', 'media:manage',
      'order_request:read', 'dashboard:read',
    ].map(bySlug),
    isSystem: true,
  },
]);
4.4. themes
js
{
  _id: ObjectId,
  name, slug (unique), shortDescription, description,
  categoryIds: [ObjectId], tagIds: [ObjectId],
  thumbnail: ObjectId, gallery: [ObjectId],
  demoUrl: String,                    // "/xem-truoc/thoi-trang" hoặc URL ngoài
  demoType: 'internal' | 'external',
  price: Number, salePrice: Number, currency: String,
  // Trường dành cho tương lai — để trống ở scope này
  licenseTypes: [],
  fileId: ObjectId,
  currentVersion: String,
  //
  techStack: [String],
  status: 'draft' | 'published' | 'archived',
  isFeatured: Boolean,
  stats: { views, orderRequestCount, ratingAvg: 0, ratingCount: 0 },
  seo: { title, description, keywords, ogImage },
  createdBy, updatedBy, publishedAt, deletedAt,
  createdAt, updatedAt
}
// Index: { slug: 1 } unique
// Index: { status: 1, isFeatured: 1, createdAt: -1 }
// Index: { categoryIds: 1, status: 1 }
// Index text: { name: 'text', shortDescription: 'text', 'seo.title': 'text' }
// Index: { price: 1 }
4.5. categories
js
{ _id, name, slug (unique), description, parentId, thumbnail,
  order, status, themeCount, createdAt, updatedAt }
// Index: { slug: 1 } unique, { parentId: 1, order: 1 }
4.6. tags (tùy chọn)
js
{ _id, name, slug (unique), themeCount, createdAt, updatedAt }
4.7. media
js
{ _id, filename, originalName, mimeType, size,
  url, key, provider: 'r2' | 's3',
  type: 'image' | 'file', uploadedBy, createdAt, updatedAt }
4.8. order_requests ⭐
js
{
  _id: ObjectId,
  code: String,                       // "REQ-20251128-0001"
  customer: {
    name, email, phone,               // required
    company, address, note
  },
  themeId: ObjectId,                  // nullable
  themeName: String,                  // snapshot
  themeSlug: String,                  // snapshot
  budget: Number,
  timeline: String,
  message: String,
  status: String,                     // new | contacted | quoted | converted | rejected | spam
  adminNote: String,
  assignedToId: ObjectId,
  contactedAt, quotedAt, convertedAt, rejectedAt: Date,
  source: String,                     // "theme_detail" | "contact_page"
  ipAddress: String, userAgent: String,
  createdAt, updatedAt
}
// Index: { code: 1 } unique, { status: 1, createdAt: -1 }
// Index: { themeId: 1, createdAt: -1 }, { "customer.email": 1 }, { "customer.phone": 1 }
4.9. contact_requests (tùy chọn)
js
{ _id, name, email, phone, subject, message,
  status: 'new' | 'replied' | 'closed' | 'spam',
  adminNote, ipAddress, createdAt, updatedAt }
4.10. audit_logs
js
{ _id, userId, action, resource, resourceId, changes,
  ipAddress, userAgent, createdAt }
// Index: { userId: 1, createdAt: -1 }, { resource: 1, resourceId: 1 }
4.11. refresh_tokens
js
{ _id, userId, tokenHash (unique), device, ip, userAgent,
  expiresAt, revokedAt, createdAt }
// Index: { tokenHash: 1 } unique, { userId: 1 }, TTL trên expiresAt
4.12. settings
js
{ _id, key (unique), value, group, updatedBy, updatedAt }
5. HỆ THỐNG PHÂN QUYỀN (RBAC) — CHI TIẾT ⭐
5.1. Mô hình: User → Roles → Permissions → API
text
┌──────────────┐       ┌───────────────┐       ┌───────────────┐
│ admin_users  │───┬──►│    roles      │───┬──►│  permissions  │
│  roleIds[]   │   │   │ permissionIds[]│   │   │  slug         │
└──────────────┘   │   └───────────────┘   │   └───────────────┘
                   │                        │
        (nhiều role)          (nhiều permission / role)
                   │                        │
                   ▼                        ▼
        User có nhiều role       Permissions = HỢP của tất cả role
                   │
                   ▼
        ["theme:create", "theme:read", "order_request:read", ...]
                   │
                   ▼
        API endpoint @RequirePermissions('theme:create') → check
Quy tắc:

1 user có nhiều role.

1 role có nhiều permission.

Permission của user = hợp (union) tất cả permission của tất cả role.

API check: user có đủ tất cả permission yêu cầu của endpoint không.

super_admin bypass toàn bộ guard.

5.2. Luồng xử lý khi admin login
text
POST /auth/login
  ↓
1. Verify email/password
2. Load admin_user, populate roleIds, populate roleIds.permissionIds
3. Flatten permissions: ['theme:create', 'theme:read', ...]
4. Sinh JWT access token với payload:
   {
     sub: userId,
     email,
     roles: ['admin', 'editor'],            // slug
     permissions: ['theme:create', ...],    // flatten
     jti: uuid,
     iat, exp: 15 phút
   }
5. Sinh refresh token (7 ngày), lưu hash vào refresh_tokens
6. Trả access + set refresh trong httpOnly cookie
Tại sao embed permission vào JWT?

Guard check O(1), không query DB mỗi request.

Với ~20 permission × ~20 byte ≈ 400 byte → an toàn (JWT giới hạn ~4KB).

Khi permission thay đổi: revoke refresh token → user login lại → nhận permission mới. Access token cũ ≤15 phút tự hết hạn.

5.3. Guard check permission ở API
ts
// common/decorators/permissions.decorator.ts
import { SetMetadata } from '@nestjs/common';
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata('permissions', permissions);
ts
// common/guards/permission.guard.ts
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      'permissions',
      [ctx.getHandler(), ctx.getClass()],
    );
    if (!required || required.length === 0) return true;

    const user = ctx.switchToHttp().getRequest().user;
    if (!user) throw new ForbiddenException('Chưa đăng nhập');

    // Super admin bypass
    if (user.roles?.includes('super_admin')) return true;

    const userPerms = new Set<string>(user.permissions ?? []);
    const missing = required.filter(p => !userPerms.has(p));
    if (missing.length > 0) {
      throw new ForbiddenException(`Thiếu quyền: ${missing.join(', ')}`);
    }
    return true;
  }
}
5.4. JwtStrategy — load user + permissions
ts
// modules/auth/strategies/jwt.strategy.ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    return {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles ?? [],
      permissions: payload.permissions ?? [],
    };
  }
}
req.user sau guard:

ts
{
  id: '...',
  email: '...',
  roles: ['admin', 'editor'],
  permissions: ['theme:create', 'theme:read', ...]
}
5.5. Sử dụng trong controller
ts
// modules/themes/admin-theme.controller.ts
@Controller('admin/themes')
@UseGuards(JwtGuard, PermissionGuard)
export class AdminThemeController {
  @Get()
  @RequirePermissions('theme:read')
  findAll(@Query() q: ListThemeDto) {
    return this.themeService.findAll(q);
  }

  @Post()
  @RequirePermissions('theme:create')
  create(@Body() dto: CreateThemeDto, @CurrentUser() user: AuthUser) {
    return this.themeService.create(dto, user);
  }

  @Patch(':id')
  @RequirePermissions('theme:update')
  update(@Param('id') id: string, @Body() dto: UpdateThemeDto) {
    return this.themeService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('theme:delete')
  remove(@Param('id') id: string) {
    return this.themeService.remove(id);
  }

  @Post(':id/publish')
  @RequirePermissions('theme:publish')
  publish(@Param('id') id: string) {
    return this.themeService.publish(id);
  }
}
ts
// modules/order-requests/admin-order-request.controller.ts
@Controller('admin/order-requests')
@UseGuards(JwtGuard, PermissionGuard)
export class AdminOrderRequestController {
  @Get()
  @RequirePermissions('order_request:read')
  findAll(@Query() q: ListOrderRequestDto) { ... }

  @Patch(':id')
  @RequirePermissions('order_request:update')
  update(@Param('id') id: string, @Body() dto: UpdateOrderRequestDto) { ... }

  @Delete(':id')
  @RequirePermissions('order_request:delete')
  remove(@Param('id') id: string) { ... }
}
5.6. API quản lý role & permission
Method	Endpoint	Mô tả	Quyền
GET	/admin/permissions	List tất cả permission (group theo group)	role:manage
GET	/admin/roles	List role + permissions đã gán	role:manage
GET	/admin/roles/:id	Chi tiết role	role:manage
POST	/admin/roles	Tạo role mới (kèm permissionIds)	role:manage
PATCH	/admin/roles/:id	Sửa role, cập nhật permissionIds	role:manage
DELETE	/admin/roles/:id	Xóa role (không cho xóa nếu isSystem)	role:manage
Service update role.permissionIds:

ts
// modules/rbac/role.service.ts
async updatePermissions(roleId: string, permissionIds: string[], actorId: string) {
  const role = await this.roleModel.findById(roleId);
  if (!role) throw new NotFoundException();
  if (role.isSystem && role.slug === 'super_admin') {
    throw new BadRequestException('Không thể sửa quyền của Super Admin');
  }

  const count = await this.permissionModel.countDocuments({
    _id: { $in: permissionIds },
  });
  if (count !== permissionIds.length) {
    throw new BadRequestException('Có permission không hợp lệ');
  }

  const before = role.permissionIds;
  role.permissionIds = permissionIds.map(id => new Types.ObjectId(id));
  await role.save();

  await this.auditService.log({
    userId: actorId,
    action: 'role.update_permissions',
    resource: 'role',
    resourceId: role._id,
    changes: { before, after: role.permissionIds },
  });

  // Revoke refresh token của user thuộc role này → bắt login lại
  const affectedUsers = await this.adminUserModel.find(
    { roleIds: role._id }, '_id'
  );
  await this.refreshTokenModel.updateMany(
    { userId: { $in: affectedUsers.map(u => u._id) }, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  return role;
}
5.7. Admin UI — Trang /quan-tri/roles
text
┌──────────────────────────────────────────────────────┐
│  Vai trò & Phân quyền                                 │
├──────────────────────────────────────────────────────┤
│  [+ Thêm vai trò]                                     │
│                                                       │
│  ┌──────────────────────────────────────────────┐   │
│  │ Super Admin  (5 users)  [Không thể sửa]       │   │
│  ├──────────────────────────────────────────────┤   │
│  │ Admin        (2 users)  [Sửa] [Xóa]          │   │
│  ├──────────────────────────────────────────────┤   │
│  │ Editor       (3 users)  [Sửa] [Xóa]          │   │
│  └──────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────┘
Click "Sửa" → màn hình permission matrix:

text
┌──────────────────────────────────────────────────────┐
│  Phân quyền cho role "Admin"                          │
├──────────────────────────────────────────────────────┤
│  ▼ Giao diện (theme)                                  │
│    ☑ Xem giao diện        (theme:read)               │
│    ☑ Tạo giao diện        (theme:create)             │
│    ☑ Sửa giao diện        (theme:update)             │
│    ☑ Xóa giao diện        (theme:delete)             │
│    ☑ Publish giao diện    (theme:publish)            │
│                                                       │
│  ▼ Đơn đặt mua (order_request)                        │
│    ☑ Xem đơn đặt mua                                  │
│    ☑ Cập nhật đơn đặt mua                             │
│    ☐ Xóa đơn đặt mua                                  │
│                                                       │
│  ▼ Hệ thống                                           │
│    ☐ Quản lý role & permission                        │
│    ☐ Cấu hình hệ thống                                │
│    ☑ Xem audit log                                    │
│                                                       │
│  [Hủy]  [Lưu thay đổi]                                │
└──────────────────────────────────────────────────────┘
Frontend (rút gọn):

tsx
// app/(admin)/quan-tri/roles/[id]/page.tsx
export default function EditRolePage({ params }) {
  const { data: role } = useQuery({
    queryKey: ['role', params.id],
    queryFn: () => api.get(`/admin/roles/${params.id}`),
  });
  const { data: permissions } = useQuery({
    queryKey: ['permissions'],
    queryFn: () => api.get('/admin/permissions'),
  });

  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    if (role) setSelected(role.permissionIds.map((p: any) => p._id));
  }, [role]);

  const grouped = groupBy(permissions, 'group');
  const mutation = useMutation({
    mutationFn: (ids: string[]) =>
      api.patch(`/admin/roles/${params.id}`, { permissionIds: ids }),
    onSuccess: () => toast.success('Đã cập nhật quyền'),
  });

  return (
    <form onSubmit={() => mutation.mutate(selected)}>
      {Object.entries(grouped).map(([group, perms]) => (
        <fieldset key={group}>
          <legend>{groupLabel[group]}</legend>
          {perms.map(p => (
            <label key={p._id}>
              <input
                type="checkbox"
                checked={selected.includes(p._id)}
                onChange={e => {
                  setSelected(prev =>
                    e.target.checked
                      ? [...prev, p._id]
                      : prev.filter(id => id !== p._id),
                  );
                }}
              />
              {p.name} <code>({p.slug})</code>
            </label>
          ))}
        </fieldset>
      ))}
      <button type="submit">Lưu thay đổi</button>
    </form>
  );
}
5.8. Nguyên tắc vàng
isSystem: true cho permission đang được code dùng → không cho xóa qua UI.

super_admin luôn bypass guard.

API luôn check bằng slug, không check bằng _id.

Khi thêm permission mới: thêm vào seed, chạy migration up. Code API reference slug. Không cần restart BE.

Khi sửa permission của role: revoke refresh token của user thuộc role đó.

Cache (khi cần): nếu permission list >50, chuyển sang lưu roleIds trong JWT + cache roleId → permissions[] trong Redis. Guard không đổi logic.

6. TÍNH NĂNG
6.1. Public (khách — KHÔNG đăng nhập)
#	Tính năng	Mô tả
1	Duyệt kho giao diện	Grid + filter, sort
2	Tìm kiếm	MongoDB text index
3	Trang chi tiết theme	Gallery, mô tả, giá tham khảo, nút "Xem trước" + "Đặt mua"
4	Live preview	Route /xem-truoc/[slug] + iframe, đổi device, mở tab mới
5	Form đặt mua	Tạo order_request
6	Form liên hệ	Tạo contact_request
7	Trang tĩnh	Giới thiệu, chính sách
6.2. Admin (đăng nhập + permission)
#	Tính năng	Permission
1	Dashboard	dashboard:read
2	CRUD theme	theme:*
3	Publish theme	theme:publish
4	Quản lý danh mục	category:manage
5	Upload media	media:manage
6	Quản lý lead đặt mua	order_request:read/update/delete
7	Quản lý liên hệ	contact_request:read/update
8	Quản lý admin user	user:*
9	Quản lý role & permission	role:manage
10	Cấu hình site	setting:manage
11	Xem audit log	audit:read
6.3. Trạng thái lead (order_requests.status)
text
new → contacted → quoted → converted
                    ↘ rejected
                    ↘ spam
Mỗi lần đổi trạng thái ghi audit_log.

7. API DESIGN
7.1. Public endpoints (không auth)
Method	Endpoint	Mô tả
GET	/themes	List + filter + pagination
GET	/themes/:slug	Chi tiết theme
GET	/themes/:slug/related	Theme cùng danh mục
GET	/categories	Danh mục
POST	/order-requests	Form đặt mua (rate limit 3/giờ/IP)
POST	/contact-requests	Form liên hệ
GET	/settings/public	Settings public (tên site, hotline, email)
7.2. Admin endpoints
Method	Endpoint	Permission
POST	/auth/login	Public
POST	/auth/refresh	Cookie
POST	/auth/logout	Auth
GET	/admin/me	Auth
─ Themes ─		
GET	/admin/themes	theme:read
POST	/admin/themes	theme:create
PATCH	/admin/themes/:id	theme:update
DELETE	/admin/themes/:id	theme:delete
POST	/admin/themes/:id/publish	theme:publish
─ Categories ─		
GET	/admin/categories	category:manage
POST	/admin/categories	category:manage
PATCH	/admin/categories/:id	category:manage
DELETE	/admin/categories/:id	category:manage
─ Media ─		
POST	/admin/media/upload	media:manage
─ Order requests ─		
GET	/admin/order-requests	order_request:read
GET	/admin/order-requests/:id	order_request:read
PATCH	/admin/order-requests/:id	order_request:update
DELETE	/admin/order-requests/:id	order_request:delete
─ Contact ─		
GET	/admin/contact-requests	contact_request:read
PATCH	/admin/contact-requests/:id	contact_request:update
─ Users ─		
GET	/admin/users	user:read
POST	/admin/users	user:create
PATCH	/admin/users/:id	user:update
DELETE	/admin/users/:id	user:delete
─ Roles & Permissions ─		
GET	/admin/permissions	role:manage
GET	/admin/roles	role:manage
POST	/admin/roles	role:manage
PATCH	/admin/roles/:id	role:manage
DELETE	/admin/roles/:id	role:manage
─ System ─		
GET	/admin/settings	setting:manage
PATCH	/admin/settings	setting:manage
GET	/admin/audit-logs	audit:read
GET	/admin/dashboard/stats	dashboard:read
Docs đầy đủ qua Swagger tại /api/docs.

8. LUỒNG NGHIỆP VỤ
8.1. Khách xem và đặt mua
text
1. Khách vào /kho-giao-dien → danh sách theme
2. Click theme → /kho-giao-dien/thoi-trang
   ├→ Layout chi tiết
   └→ <iframe src="/xem-truoc/thoi-trang"> — live preview
3. Click "Đặt mua" → mở modal form
4. Điền form → POST /order-requests
   ├→ Rate limit (Redis 3/IP/giờ)
   ├→ reCAPTCHA v3
   ├→ Tạo order_request status = "new"
   ├→ Gửi email cho admin + khách
   └→ Trả mã "REQ-..."
8.2. Admin xử lý lead
text
1. Admin login → JWT chứa permissions
2. /quan-tri/don-dat-mua → GET /admin/order-requests
   └→ Guard check 'order_request:read' ✓
3. Đổi status new → contacted → quoted → converted
   └→ PATCH /admin/order-requests/:id
      └→ Guard check 'order_request:update' ✓
4. Mỗi thay đổi ghi audit_log
8.3. Preview iframe
text
1. theme.demoUrl = "/xem-truoc/thoi-trang" (internal)
2. Route /xem-truoc/thoi-trang render demo component
3. Layout riêng, KHÔNG có header/footer công ty
4. Iframe nhúng → click menu → URL thanh địa chỉ KHÔNG đổi
   (hành vi mặc định của iframe — không cần code gì)
9. BẢO MẬT
Password: bcrypt cost 12

JWT: access 15m, refresh 7d, jti để revoke

Rate limit (Redis):

Login: 5/phút/IP

Form đặt mua: 3/giờ/IP

API chung: 100/phút/user

reCAPTCHA v3 trên form public

CORS: chỉ domain FE

Helmet + CSP

Upload: validate MIME + magic bytes, max 10MB ảnh, 100MB ZIP

Audit log mọi thao tác admin

Backup MongoDB daily

Không cho xóa role isSystem: true và không cho sửa permissionIds của super_admin

10. SẴN SÀNG SCALE
Khi cần thêm	Việc phải làm	Ảnh hưởng code cũ
Tài khoản khách	Thêm customers collection + module	Không đụng admin
Thanh toán online	Thêm module orders + payments	order_requests giữ nguyên, lead đã chốt → convert
License + download	Thêm module licenses + downloads	themes.fileId đã có sẵn
Review	Thêm module reviews	themes.stats.ratingAvg đã có sẵn
Coupon	Thêm module coupons	Không đụng gì
Search nâng cao	Thêm Meilisearch	Chỉ đổi adapter search
Permission list lớn	Chỉ lưu roleIds trong JWT + cache Redis	Chỉ đổi JwtStrategy + Guard, không đổi controller
Checklist "chừa chỗ":

✅ MongoDB Replica Set bật từ đầu (sẵn sàng transaction khi thêm payment)

✅ themes có sẵn fileId, licenseTypes, currentVersion, stats.ratingAvg

✅ order_requests snapshot đầy đủ để migrate sang orders

✅ Permission lưu DB → thêm tính năng mới không cần sửa schema

✅ Monorepo chia sẻ type FE/BE

✅ Preview route tách layout

✅ Storage R2 (sẵn cho file ZIP)

11. ROADMAP TRIỂN KHAI
Phase	Thời lượng	Nội dung
P0 — Setup	3–5 ngày	Monorepo, CI/CD, MongoDB replica, Redis, R2, base NestJS + Next.js
P1 — Auth + RBAC	3 ngày	Login admin, JWT, seed permissions/roles, guard, trang quản lý role
P2 — Core catalog	1 tuần	Theme CRUD, category, media, public list/detail, preview iframe
P3 — Lead & admin	1 tuần	Form đặt mua, quản lý lead, dashboard, audit log, rate limit
P4 — Polish	3 ngày	SEO, performance, email, monitoring, deploy
Tổng: ~3 tuần cho 1 dev full-stack.

12. GHI CHÚ QUAN TRỌNG CHO TEAM
Permission lưu DB, không hard-code. Khi thêm tính năng mới, chỉ cần thêm document permission vào seed + code dùng slug đó. Không sửa schema.

Seed permissions và roles phải idempotent — dùng upsert theo slug, chạy nhiều lần không tạo trùng.

Guard check permission từ JWT payload, không query DB mỗi request → nhanh.

Khi admin sửa permission của role → revoke refresh token của user thuộc role đó. User login lại nhận permission mới. Access token cũ ≤15 phút tự hết hạn.

super_admin bypass toàn bộ guard — phòng trường hợp ai đó xóa nhầm permission của role này.

isSystem: true cho permission và role mặc định → không cho xóa qua UI, chỉ seed mới sửa được.

Bật MongoDB Replica Set ngay từ đầu — sẵn sàng cho transaction khi thêm payment.

Tuyệt đối tách admin_users khỏi customers (khi thêm) — tránh rủi ro bảo mật.

Rate limit form đặt mua chặt — form public là mục tiêu spam #1. Dùng reCAPTCHA v3 + Redis rate limit + honeypot field.

Preview route phải tách layout — không dùng chung app/layout.tsx có header/footer công ty.

order_requests.customer là snapshot — lưu cả themeName, themeSlug để theme bị xóa vẫn hiển thị đúng.

Sinh code order_requests.code dạng REQ-YYYYMMDD-XXXX — dễ đọc, dễ trao đổi qua điện thoại/email.

Mọi thao tác admin ghi/sửa/xóa phải vào audit_logs — có bằng chứng khi tranh chấp.

Đặt tên field trong schema giống hệt brief đầy đủ — để khi scale, không phải migrate dữ liệu.