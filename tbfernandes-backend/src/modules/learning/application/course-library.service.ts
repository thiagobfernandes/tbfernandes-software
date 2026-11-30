import { Injectable, Logger, Inject } from '@nestjs/common';
import { OwnerContext, UnitOfWork } from '../../../common/application';
import {
  CourseRepository,
  type Activity,
  type Playback,
} from '../domain/course-repository';
import { validateCatalog, gradeAnswer } from '../domain/course-content';
import type { CatalogItem, PersonalContent } from '../domain/course-content';
import { CONTENT_PROVIDERS, type ContentProvider } from './content-provider';

@Injectable()
export class CourseLibraryService {
  private readonly logger = new Logger(CourseLibraryService.name);
  constructor(
    private readonly repo: CourseRepository,
    private readonly owner: OwnerContext,
    private readonly uow: UnitOfWork,
    @Inject(CONTENT_PROVIDERS)
    private readonly sources: readonly ContentProvider[],
  ) {}

  library() {
    return this.repo.library(this.owner.currentOwnerId());
  }
  noteLinks(content: string) {
    return this.repo.noteLinks(this.owner.currentOwnerId(), content);
  }
  setNoteLink(content: string, note: string, link: boolean) {
    return this.repo.setNoteLink(
      this.owner.currentOwnerId(),
      content,
      note,
      link,
    );
  }
  saveContent(id: string, input: PersonalContent) {
    return this.repo.saveContent(this.owner.currentOwnerId(), id, input);
  }
  archive(id: string, archived: boolean) {
    return this.repo.archive(this.owner.currentOwnerId(), id, archived);
  }
  async importCatalog() {
    const totals = { imported: 0, failed: 0 };
    for (const source of this.sources) {
      const result = await this.importSource(source);
      totals.imported += result.imported;
      totals.failed += result.failed;
    }
    return totals;
  }
  private async importSource(source: ContentProvider) {
    const provider = source.name;
    let imported = 0;
    let failed = 0;
    let collections: CatalogItem[][] = [];
    try {
      collections = await source.discover();
    } catch {
      failed++;
      this.logger.error({ event: 'course_discovery_failed', provider });
    }
    for (const items of collections) {
      try {
        items.forEach((item) => source.validateSource(item));
        validateCatalog(items);
        await this.uow.run(async () => {
          for (const [order, item] of items.entries())
            await this.repo.importItem(provider, item, order);
        });
        imported += items.length;
      } catch (failure) {
        failed++;
        this.logger.error({
          event: 'course_import_failed',
          provider,
          course: items[0]?.key,
          error: failure instanceof Error ? failure.name : 'unknown',
        });
      }
    }
    await this.repo.logImport(
      this.owner.currentOwnerId(),
      provider,
      imported,
      failed,
    );
    this.logger.log({
      event: 'course_import_finished',
      provider,
      imported,
      failed,
    });
    return { imported, failed };
  }
  async visit(lesson: string, activity: Activity) {
    await this.repo.resource(this.owner.currentOwnerId(), lesson, ['lesson']);
    return this.uow.run(() =>
      this.repo.visit(this.owner.currentOwnerId(), lesson, activity),
    );
  }
  async position(resource: string, playback: Playback) {
    await this.repo.resource(this.owner.currentOwnerId(), resource, ['video']);
    await this.repo.position(this.owner.currentOwnerId(), resource, playback);
  }
  async attempt(resource: string, id: string, answer: string, seconds: number) {
    const metadata = await this.repo.resource(
      this.owner.currentOwnerId(),
      resource,
      ['exercise', 'quiz'],
    );
    const correct = await this.repo.attempt(
      this.owner.currentOwnerId(),
      resource,
      id,
      answer,
      gradeAnswer(metadata, answer),
      seconds,
    );
    return { correct, explanation: metadata.explanation };
  }
}
