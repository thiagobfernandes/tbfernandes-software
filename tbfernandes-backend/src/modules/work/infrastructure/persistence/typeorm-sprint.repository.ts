import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../../../infrastructure/database/base.repository';
import { TransactionalManager } from '../../../../infrastructure/database/transactions';
import { Sprint, SprintRepository } from '../../domain';
import { SprintPersistenceMapper as Mapper } from './mappers/sprint.persistence-mapper';
import { SprintEntity } from './sprint.entity';

@Injectable()
export class TypeOrmSprintRepository extends SprintRepository {
  private readonly rows: BaseRepository<SprintEntity>;

  constructor(tx: TransactionalManager) {
    super();
    this.rows = new BaseRepository(SprintEntity, tx);
  }

  async create(sprint: Sprint): Promise<Sprint> {
    await this.rows.insertEntity(Mapper.toEntity(sprint));
    return sprint;
  }

  async save(sprint: Sprint): Promise<Sprint> {
    const existing = await this.rows.findOwned(sprint.ownerId, sprint.id);
    return Mapper.toDomain(
      await this.rows.saveEntity(
        Mapper.toEntity(sprint, existing ?? undefined),
      ),
    );
  }

  async findById(ownerId: string, id: string): Promise<Sprint | null> {
    const entity = await this.rows.findOwned(ownerId, id);
    return entity && Mapper.toDomain(entity);
  }

  async findAll(ownerId: string, projectId?: string | null): Promise<Sprint[]> {
    const rows = await this.rows.findAllOwned(ownerId, {
      where: projectId ? { projectId } : {},
      order: { startDate: 'ASC', createdAt: 'ASC' },
    });
    return rows.map((row) => Mapper.toDomain(row));
  }

  delete(sprint: Sprint): Promise<void> {
    return this.rows.deleteOwned(sprint.ownerId, sprint.id);
  }
}
