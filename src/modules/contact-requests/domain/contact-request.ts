export const CONTACT_REQUEST_STATUSES = ['new', 'replied', 'closed', 'spam'] as const;
export type ContactRequestStatus = (typeof CONTACT_REQUEST_STATUSES)[number];

export interface ContactRequestRecord {
  _id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactRequestStatus;
  adminNote: string;
  ipAddress: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateContactRequestInput {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  recaptchaToken?: string;
}

export interface UpdateContactRequestInput {
  status?: ContactRequestStatus;
  adminNote?: string;
}

export interface ContactRequestListQuery {
  page?: number;
  limit?: number;
  status?: ContactRequestStatus;
  search?: string;
}

export interface ContactRequestPage {
  items: ContactRequestRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
