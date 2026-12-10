import { Injectable } from '@nestjs/common';
import {
  IdGenerator,
  OwnerContext,
  UnitOfWork,
} from '../../../common/application';
import { NotFoundError } from '../../../common/domain';
import {
  ProjectRepository,
  Sprint,
  SprintDetails,
  SprintProjectChangeError,
  SprintRepository,
} from '../domain';

@Injectable()
export class SprintService {
  constructor(
    private readonly sprints: SprintRepository,
    private readonly projects: ProjectRepository,
    private readonly owner: OwnerContext,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  create(details: SprintDetails): Promise<Sprint> {
    return this.uow.run(async () => {
      const ownerId = this.owner.currentOwnerId();
      if (!(await this.projects.exists(ownerId, details.projectId)))
        throw new NotFoundError('O projeto', details.projectId);
      return this.sprints.create(
        Sprint.create(this.ids.forNewAggregate(), ownerId, details),
      );
    });
  }

  update(id: string, details: SprintDetails): Promise<Sprint> {
    return this.uow.run(async () => {
      const sprint = await this.get(id);
      if (details.projectId !== sprint.projectId)
        throw new SprintProjectChangeError();
      sprint.update(details);
      return this.sprints.save(sprint);
    });
  }

  delete(id: string): Promise<void> {
    return this.uow.run(async () => this.sprints.delete(await this.get(id)));
  }

  async get(id: string): Promise<Sprint> {
    const sprint = await this.sprints.findById(this.owner.currentOwnerId(), id);
    if (!sprint) throw new NotFoundError('A sprint', id);
    return sprint;
  }

  list(projectId: string | null): Promise<Sprint[]> {
    return this.sprints.findAll(this.owner.currentOwnerId(), projectId);
  }
}
