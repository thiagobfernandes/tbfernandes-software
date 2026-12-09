import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  HttpCode,
  Param,
  Query,
  ParseIntPipe,
  UploadedFile,
  UseInterceptors,
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ValidatedBody, IdParam } from '../../../common/decorators';
import { Joi } from '../../../common/protocols';
import { StudyMaterialService } from '../application/study-material.service';
import type { Upload, MaterialInput, Details } from '../domain/study-material';
const text = Joi.string().trim().allow('').default('');
const schema = Joi.object({
  title: Joi.string().trim().max(200).required(),
  description: text.max(4000),
  discipline: text.max(160),
  subject: text.max(160),
  tags: text.max(1000),
  kind: Joi.string()
    .valid('pdf', 'slides', 'pptx', 'image', 'link', 'note')
    .required(),
  course: Joi.string().uuid(),
  url: Joi.when('kind', {
    is: 'link',
    then: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .required(),
    otherwise: Joi.forbidden(),
  }),
  note: Joi.when('kind', {
    is: 'note',
    then: Joi.string().uuid().required(),
    otherwise: Joi.forbidden(),
  }),
});
const pageNumber = Joi.number().integer().positive().required();
const scope = Joi.object({ page: pageNumber.allow(null) });
@Controller('study-materials')
export class StudyMaterialController {
  constructor(private service: StudyMaterialService) {}
  @Get() list() {
    return this.service.list();
  }
  @Get('notes/:id') backlinks(@IdParam() id: string) {
    return this.service.backlinks(id);
  }
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 9 * 1024 * 1024,
        fields: 12,
        files: 1,
        fieldSize: 16000,
      },
    }),
  )
  create(
    @ValidatedBody(schema) body: MaterialInput,
    @UploadedFile() file?: Upload,
  ) {
    return this.service.create(body, file);
  }
  @Put(':id')
  @HttpCode(204)
  edit(
    @IdParam() id: string,
    @ValidatedBody(
      Joi.object({
        title: Joi.string().trim().max(200).required(),
        description: text.max(4000),
        discipline: text.max(160),
        subject: text.max(160),
        tags: text.max(1000),
        course: Joi.string().uuid().allow(null).default(null),
      }),
    )
    input: Details,
  ) {
    return this.service.edit(id, input);
  }
  @Delete(':id')
  @HttpCode(204)
  remove(@IdParam() id: string) {
    return this.service.remove(id);
  }
  @Get(':id/links') links(@IdParam() id: string) {
    return this.service.links(id);
  }
  @Put(':id/links/:note')
  @HttpCode(204)
  link(
    @IdParam() id: string,
    @IdParam('note') note: string,
    @ValidatedBody(scope) body: { page: number | null },
  ) {
    return this.service.link(id, note, body.page);
  }
  @Delete(':id/links/:note')
  @HttpCode(204)
  unlink(
    @IdParam() id: string,
    @IdParam('note') note: string,
    @ValidatedBody(scope) body: { page: number | null },
  ) {
    return this.service.unlink(id, note, body.page);
  }
  @Put(':id/progress')
  @HttpCode(204)
  progress(
    @IdParam() id: string,
    @ValidatedBody(Joi.object({ page: pageNumber })) body: { page: number },
  ) {
    return this.service.progress(id, body.page);
  }
  @Get(':id/pages/:page') async preview(
    @IdParam() id: string,
    @Param('page', ParseIntPipe) page: number,
    @Query('thumbnail') thumbnail?: string,
  ) {
    const asset = await this.service.asset(id, page, thumbnail === '1');
    return new StreamableFile(asset.data, { type: asset.mime });
  }
  @Get(':id/original') async original(@IdParam() id: string) {
    const asset = await this.service.asset(id);
    return new StreamableFile(asset.data, {
      type: asset.mime,
      disposition:
        "attachment; filename*=UTF-8''" + encodeURIComponent(asset.filename!),
    });
  }
}
