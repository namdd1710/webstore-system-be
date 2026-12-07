import type { DashboardStats } from '../domain/dashboard';

export abstract class DashboardRepository {
  abstract stats(): Promise<DashboardStats>;
}
