import { Controller, Delete, Get, Post, Put, HttpCode } from '@nestjs/common';
import { IdParam, ValidatedBody } from '../../../common/decorators';
import { Joi } from '../../../common/protocols';
import { CourseLibraryService } from '../application/course-library.service';
import type { Activity, Playback } from '../domain/course-repository';

import type { PersonalContent } from '../domain/course-content';

const seconds = Joi.number().integer().min(0).max(86400).required();
const id = Joi.string().uuid().required();

@Controller('course-library')
export class CourseLibraryController {
  constructor(private readonly service: CourseLibraryService) {}
  @Get() library() {
    return this.service.library();
  }
  @Get('content/:id/links')
  noteLinks(@IdParam() content: string) {
    return this.service.noteLinks(content);
  }
  @Put('content/:id/links/:note')
  @HttpCode(204)
  link(@IdParam() content: string, @IdParam('note') note: string) {
    return this.service.setNoteLink(content, note, true);
  }
  @Delete('content/:id/links/:note')
  @HttpCode(204)
  unlink(@IdParam() content: string, @IdParam('note') note: string) {
    return this.service.setNoteLink(content, note, false);
  }
  @Put('content/:id')
  @HttpCode(204)
  saveContent(
    @IdParam() item: string,
    @ValidatedBody(
      Joi.object({
        kind: Joi.string()
          .valid(
            'course',
            'unit',
            'topic',
            'lesson',
            'article',
            'video',
            'external_resource',
            'exercise',
          )
          .required(),
        parent: Joi.when('kind', {
          is: 'course',
          then: Joi.valid(null).required(),
          otherwise: id,
        }),
        title: Joi.string().trim().max(200).required(),
        description: Joi.string().max(20000).allow('').default(''),
        order: Joi.number().integer().min(0).max(100000).required(),
        url: Joi.string()
          .uri({ scheme: ['https', 'http'] })
          .max(2048),
        answer: Joi.when('kind', {
          is: 'exercise',
          then: Joi.string()
            .trim()
            .pattern(/^[+-]?\d+(?:[.,]\d+)?$/)
            .max(100)
            .required(),
          otherwise: Joi.forbidden(),
        }),
        material: Joi.when('kind', {
          is: 'external_resource',
          then: Joi.string().uuid(),
          otherwise: Joi.forbidden(),
        }),
      }),
    )
    input: PersonalContent,
  ) {
    return this.service.saveContent(item, input);
  }
  @Put('courses/:id/archive')
  @HttpCode(204)
  archive(
    @IdParam() course: string,
    @ValidatedBody(Joi.object({ archived: Joi.boolean().required() }))
    body: { archived: boolean },
  ) {
    return this.service.archive(course, body.archived);
  }
  @Post('imports') importCatalog() {
    return this.service.importCatalog();
  }
  @Put('lessons/:id')
  @HttpCode(204)
  visit(
    @IdParam() lesson: string,
    @ValidatedBody(
      Joi.object({ id, seconds, completed: Joi.boolean().required() }),
    )
    body: Activity,
  ) {
    return this.service.visit(lesson, body);
  }
  @Put('videos/:id')
  @HttpCode(204)
  position(
    @IdParam() video: string,
    @ValidatedBody(
      Joi.object({
        id,
        seconds,
        watched: seconds,
        sequence: Joi.number().integer().positive().required(),
      }),
    )
    body: Playback,
  ) {
    return this.service.position(video, body);
  }
  @Post('exercises/:id/attempts')
  attempt(
    @IdParam() resource: string,
    @ValidatedBody(
      Joi.object({
        id,
        answer: Joi.string().trim().max(200).required(),
        seconds,
      }),
    )
    body: { id: string; answer: string; seconds: number },
  ) {
    return this.service.attempt(resource, body.id, body.answer, body.seconds);
  }
}
