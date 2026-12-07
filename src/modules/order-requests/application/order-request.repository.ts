import type {
  OrderRequestListQuery,
  OrderRequestPage,
  OrderRequestRecord,
  OrderRequestStatus,
} from '../domain/order-request';

export type OrderRequestCreateRecord = Omit<OrderRequestRecord, '_id' | 'createdAt' | 'updatedAt'>;

export abstract class OrderRequestRepository {
  abstract findPublishedThemeSnapshot(
    themeId: string,
  ): Promise<{ themeName: string; themeSlug: string } | null>;
  abstract create(input: OrderRequestCreateRecord): Promise<OrderRequestRecord>;
  abstract list(query: OrderRequestListQuery): Promise<OrderRequestPage>;
  abstract findById(id: string): Promise<OrderRequestRecord | null>;
  abstract update(
    id: string,
    input: Partial<OrderRequestRecord>,
    expectedStatus: OrderRequestStatus,
  ): Promise<OrderRequestRecord | null>;
  abstract delete(id: string): Promise<boolean>;
}
