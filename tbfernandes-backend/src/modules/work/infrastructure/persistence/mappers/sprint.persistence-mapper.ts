import { Sprint } from '../../../domain';
import { SprintEntity } from '../sprint.entity';

export const SprintPersistenceMapper = {
  toDomain(entity: SprintEntity): Sprint {
    return Sprint.restore(entity.id, entity.ownerId, {
      projectId: entity.projectId,
      name: entity.name,
      goal: entity.goal,
      startDate: entity.startDate,
      endDate: entity.endDate,
    });
  },

  toEntity(
    sprint: Sprint,
    entity: SprintEntity = new SprintEntity(),
  ): SprintEntity {
    const details = sprint.details;
    entity.id = sprint.id;
    entity.ownerId = sprint.ownerId;
    entity.projectId = details.projectId;
    entity.name = details.name;
    entity.goal = details.goal;
    entity.startDate = details.startDate;
    entity.endDate = details.endDate;
    return entity;
  },
};
