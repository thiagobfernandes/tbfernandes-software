import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Clock } from '../../../common/application';
import {
  IdParam,
  ValidatedBody,
  ValidatedQuery,
} from '../../../common/decorators';
import { created } from '../../../common/web/created';
import { SprintService } from '../application/sprint.service';
import {
  SprintMapper,
  SprintRequest,
  sprintListQuerySchema,
  sprintRequestSchema,
  SprintResponse,
} from '../protocols';
import type { SprintListQuery, ValidSprintRequest } from '../protocols';

@ApiTags('work')
@Controller('sprints')
export class SprintController {
  constructor(
    private readonly sprints: SprintService,
    private readonly clock: Clock,
  ) {}

  @Get()
  @ApiQuery({ name: 'projectId', required: false })
  async list(
    @ValidatedQuery(sprintListQuerySchema) query: SprintListQuery,
  ): Promise<SprintResponse[]> {
    const today = this.clock.today();
    return (await this.sprints.list(query.projectId)).map((sprint) =>
      SprintMapper.toResponse(sprint, today),
    );
  }

  @Get(':id')
  async get(@IdParam() id: string): Promise<SprintResponse> {
    return SprintMapper.toResponse(
      await this.sprints.get(id),
      this.clock.today(),
    );
  }

  @Post()
  @ApiBody({ type: SprintRequest })
  async create(
    @ValidatedBody(sprintRequestSchema) body: ValidSprintRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SprintResponse> {
    const sprint = await this.sprints.create(SprintMapper.toDetails(body));
    return created(
      res,
      'sprints',
      SprintMapper.toResponse(sprint, this.clock.today()),
    );
  }

  @Put(':id')
  @ApiBody({ type: SprintRequest })
  async update(
    @IdParam() id: string,
    @ValidatedBody(sprintRequestSchema) body: ValidSprintRequest,
  ): Promise<SprintResponse> {
    return SprintMapper.toResponse(
      await this.sprints.update(id, SprintMapper.toDetails(body)),
      this.clock.today(),
    );
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@IdParam() id: string): Promise<void> {
    await this.sprints.delete(id);
  }
}
