import { Sprint } from './sprint';

export abstract class SprintRepository {
  abstract create(sprint: Sprint): Promise<Sprint>;
  abstract save(sprint: Sprint): Promise<Sprint>;
  abstract findById(ownerId: string, id: string): Promise<Sprint | null>;
  abstract findAll(
    ownerId: string,
    projectId?: string | null,
  ): Promise<Sprint[]>;
  abstract delete(sprint: Sprint): Promise<void>;
}
