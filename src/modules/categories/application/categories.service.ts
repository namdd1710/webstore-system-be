import { Injectable, NotFoundException } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';
import { AuditLogRepository } from '../../audit/application/audit-log.repository';
import type { CategoryInput, CategoryRecord } from '../domain/category';
import { CategoryRepository } from './category.repository';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly audit: AuditLogRepository,
  ) {}

  listPublic() {
    return this.categories.listPublic();
  }

  listAdmin() {
    return this.categories.listAdmin();
  }

  async getAdmin(id: string): Promise<CategoryRecord> {
    const category = await this.categories.findById(id);
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(input: CategoryInput, actorId: string, context: RequestContext) {
    const category = await this.categories.create(input);
    await this.audit.log({
      userId: actorId,
      action: 'category.create',
      resource: 'category',
      resourceId: category._id,
      changes: { after: category },
      ...context,
    });
    return category;
  }

  async update(id: string, input: CategoryInput, actorId: string, context: RequestContext) {
    const before = await this.getAdmin(id);
    const category = await this.categories.update(id, input);
    if (!category) throw new NotFoundException('Category not found');
    await this.audit.log({
      userId: actorId,
      action: 'category.update',
      resource: 'category',
      resourceId: id,
      changes: { before, after: category },
      ...context,
    });
    return category;
  }

  async remove(id: string, actorId: string, context: RequestContext): Promise<void> {
    const before = await this.getAdmin(id);
    if (!(await this.categories.delete(id))) throw new NotFoundException('Category not found');
    await this.audit.log({
      userId: actorId,
      action: 'category.delete',
      resource: 'category',
      resourceId: id,
      changes: { before },
      ...context,
    });
  }
}
