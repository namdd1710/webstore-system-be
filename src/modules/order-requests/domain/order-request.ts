export const ORDER_REQUEST_STATUSES = [
  'new',
  'contacted',
  'quoted',
  'converted',
  'rejected',
  'spam',
] as const;

export type OrderRequestStatus = (typeof ORDER_REQUEST_STATUSES)[number];

export interface OrderRequestCustomer {
  name: string;
  email: string;
  phone: string;
  company?: string;
  address?: string;
  note?: string;
}

export interface OrderRequestRecord {
  _id: string;
  code: string;
  customer: OrderRequestCustomer;
  themeId: string | null;
  themeName: string;
  themeSlug: string;
  budget: number | null;
  timeline: string;
  message: string;
  status: OrderRequestStatus;
  adminNote: string;
  assignedToId: string | null;
  contactedAt: Date | null;
  quotedAt: Date | null;
  convertedAt: Date | null;
  rejectedAt: Date | null;
  source: string;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateOrderRequestInput {
  customer: OrderRequestCustomer;
  themeId?: string | null;
  themeSlug?: string;
  budget?: number | null;
  timeline?: string;
  message?: string;
  source?: 'theme_detail' | 'contact_page';
  recaptchaToken?: string;
}

export interface UpdateOrderRequestInput {
  status?: OrderRequestStatus;
  adminNote?: string;
  assignedToId?: string | null;
}

export interface OrderRequestListQuery {
  page?: number;
  limit?: number;
  status?: OrderRequestStatus;
  search?: string;
}

export interface OrderRequestPage {
  items: OrderRequestRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function formatOrderRequestCode(date: Date, suffix: number): string {
  if (!Number.isInteger(suffix) || suffix < 0 || suffix > 9999) {
    throw new RangeError('Order request code suffix must be an integer from 0 to 9999');
  }
  const day = date.toISOString().slice(0, 10).replaceAll('-', '');
  return `REQ-${day}-${String(suffix).padStart(4, '0')}`;
}

export function canTransitionOrderRequest(
  from: OrderRequestStatus,
  to: OrderRequestStatus,
): boolean {
  if (from === to) return true;
  const allowed: Record<OrderRequestStatus, readonly OrderRequestStatus[]> = {
    new: ['contacted', 'rejected', 'spam'],
    contacted: ['quoted', 'rejected', 'spam'],
    quoted: ['converted', 'rejected', 'spam'],
    converted: [],
    rejected: [],
    spam: [],
  };
  return allowed[from].includes(to);
}
