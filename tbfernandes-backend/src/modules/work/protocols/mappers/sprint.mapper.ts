import { IsoDate } from '../../../../common/domain';
import { Sprint, SprintDetails } from '../../domain';
import { ValidSprintRequest } from '../sprint.request';
import { SprintResponse } from '../sprint.response';

export const SprintMapper = {
  toDetails(request: ValidSprintRequest): SprintDetails {
    return { ...request };
  },

  toResponse(sprint: Sprint, today: IsoDate): SprintResponse {
    return {
      id: sprint.id,
      ...sprint.details,
      phase: sprint.phaseOn(today).toLowerCase(),
    };
  },
};
