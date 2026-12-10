import { Joi, RequestFields } from '../../../common/protocols';

export class SprintRequest {
  projectId: string;
  name: string;
  goal?: string | null;
  startDate: string;
  endDate: string;
}

export interface ValidSprintRequest {
  projectId: string;
  name: string;
  goal: string | null;
  startDate: string;
  endDate: string;
}

export const sprintRequestSchema = Joi.object<ValidSprintRequest>({
  projectId: RequestFields.uuid().required(),
  name: RequestFields.requiredText(120),
  goal: RequestFields.optionalText(500),
  startDate: RequestFields.isoDate().required(),
  endDate: RequestFields.isoDate().required(),
});

export interface SprintListQuery {
  projectId: string | null;
}

export const sprintListQuerySchema = Joi.object<SprintListQuery>({
  projectId: RequestFields.optionalUuid(),
});
