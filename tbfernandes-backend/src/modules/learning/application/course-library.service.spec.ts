import { OwnerContext, UnitOfWork } from '../../../common/application';
import { CourseRepository } from '../domain/course-repository';
import type { CatalogItem } from '../domain/course-content';
import { CourseLibraryService } from './course-library.service';

describe('course import jobs', () => {
  it('keeps the valid course and records failures at collection and provider level', async () => {
    const course: CatalogItem = {
      key: 'math',
      title: 'Matemática',
      kind: 'course',
      metadata: {
        description: 'Curso próprio',
        language: 'pt-BR',
        source: 'editorial',
      },
    };
    const imports = jest.fn();
    const jobs = jest.fn();
    const repository = {
      importItem: imports,
      logImport: jobs,
    } as unknown as CourseRepository;
    const owner: OwnerContext = { currentOwnerId: () => 'owner' };
    const transaction: UnitOfWork = { run: (work) => work() };
    const source = {
      name: 'local',
      validateSource: jest.fn(),
      discover: () => [[course, course], [course]],
    };
    const unavailable = {
      ...source,
      name: 'offline',
      discover: () => Promise.reject(new Error('offline')),
    };
    const service = new CourseLibraryService(repository, owner, transaction, [
      unavailable,
      source,
    ]);
    await expect(service.importCatalog()).resolves.toEqual({
      imported: 1,
      failed: 2,
    });
    expect(imports).toHaveBeenCalledTimes(1);
    expect(jobs.mock.calls).toEqual([
      ['owner', 'offline', 0, 1],
      ['owner', 'local', 1, 1],
    ]);
  });
});
