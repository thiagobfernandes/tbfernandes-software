import { Injectable, BadRequestException } from '@nestjs/common';
import { NotFoundError } from '../../../common/domain';
import {
  IdGenerator,
  OwnerContext,
  UnitOfWork,
} from '../../../common/application';
import {
  StudyMaterialRepository,
  MaterialRenderer,
  type Upload,
  type MaterialInput,
  type Details,
} from '../domain/study-material';
@Injectable()
export class StudyMaterialService {
  constructor(
    private repo: StudyMaterialRepository,
    private renderer: MaterialRenderer,
    private owner: OwnerContext,
    private ids: IdGenerator,
    private uow: UnitOfWork,
  ) {}
  private get ownerId() {
    return this.owner.currentOwnerId();
  }
  list() {
    return this.repo.list(this.ownerId);
  }
  async create(input: MaterialInput, file?: Upload) {
    const requiresFile = !['link', 'note'].includes(input.kind);
    if (requiresFile !== Boolean(file))
      throw new BadRequestException(
        'Selecione a fonte correspondente ao tipo.',
      );
    const id = this.ids.forNewAggregate();
    const previous = await this.repo.find(this.ownerId, id);
    if (previous) return previous;
    const pages = file ? await this.renderer.render(input.kind, file) : [];
    return this.uow.run(async () => {
      const material = await this.repo.insert(
        this.ownerId,
        id,
        input,
        file,
        pages,
      );
      if (!material) {
        const existing = await this.repo.find(this.ownerId, id);
        if (!existing) throw new NotFoundError('O material', id);
        return existing;
      }
      if (input.note) await this.link(material.id, input.note, null);
      return material;
    });
  }
  edit(id: string, input: Details) {
    return this.repo.edit(this.ownerId, id, input);
  }
  remove(id: string) {
    return this.repo.remove(this.ownerId, id);
  }
  links(id: string) {
    return this.repo.links(this.ownerId, id);
  }
  backlinks(note: string) {
    return this.repo.backlinks(this.ownerId, note);
  }
  link(id: string, note: string, page: number | null) {
    return this.repo.link(this.ownerId, id, note, page);
  }
  unlink(id: string, note: string, page: number | null) {
    return this.repo.unlink(this.ownerId, id, note, page);
  }
  progress(id: string, page: number) {
    return this.repo.progress(this.ownerId, id, page);
  }
  asset(id: string, page?: number, thumbnail = false) {
    return this.repo.asset(this.ownerId, id, page, thumbnail);
  }
}
