import type {
  ContactRequestListQuery,
  ContactRequestPage,
  ContactRequestRecord,
} from '../domain/contact-request';

export type ContactRequestCreateRecord = Omit<
  ContactRequestRecord,
  '_id' | 'createdAt' | 'updatedAt'
>;

export abstract class ContactRequestRepository {
  abstract create(input: ContactRequestCreateRecord): Promise<ContactRequestRecord>;
  abstract list(query: ContactRequestListQuery): Promise<ContactRequestPage>;
  abstract findById(id: string): Promise<ContactRequestRecord | null>;
  abstract update(
    id: string,
    input: Partial<ContactRequestRecord>,
  ): Promise<ContactRequestRecord | null>;
}
