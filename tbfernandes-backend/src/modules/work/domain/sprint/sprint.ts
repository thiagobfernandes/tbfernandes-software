import { IsoDate, Require } from '../../../../common/domain';

export interface SprintDetails {
  projectId: string;
  name: string;
  goal: string | null;
  startDate: IsoDate;
  endDate: IsoDate;
}

export type SprintPhase = 'PLANNED' | 'ACTIVE' | 'CLOSED';

export class Sprint {
  private constructor(
    readonly id: string,
    readonly ownerId: string,
    private _details: SprintDetails,
  ) {}

  static create(id: string, ownerId: string, details: SprintDetails): Sprint {
    return new Sprint(
      Require.present(id, 'id'),
      Require.present(ownerId, 'ownerId'),
      Sprint.validated(details),
    );
  }

  static restore(id: string, ownerId: string, details: SprintDetails): Sprint {
    return new Sprint(id, ownerId, details);
  }

  get details(): SprintDetails {
    return { ...this._details };
  }

  get projectId(): string {
    return this._details.projectId;
  }

  update(details: Omit<SprintDetails, 'projectId'>): void {
    this._details = Sprint.validated({
      ...details,
      projectId: this._details.projectId,
    });
  }

  phaseOn(today: IsoDate): SprintPhase {
    if (today < this._details.startDate) return 'PLANNED';
    if (today > this._details.endDate) return 'CLOSED';
    return 'ACTIVE';
  }

  private static validated(details: SprintDetails): SprintDetails {
    const startDate = Require.present(details.startDate, 'startDate');
    const endDate = Require.present(details.endDate, 'endDate');
    Require.dateOrder(startDate, endDate, 'endDate');
    return {
      projectId: Require.present(details.projectId, 'projectId'),
      name: Require.text(details.name, 'name', 120),
      goal: Require.optionalText(details.goal, 'goal', 500),
      startDate,
      endDate,
    };
  }
}
