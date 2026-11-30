import type { CatalogItem } from '../domain/course-content';

export const CONTENT_PROVIDERS = Symbol('learning.contentProviders');

/** Each collection is an independent transaction on import. */
export abstract class ContentProvider {
  abstract readonly name: string;
  abstract discover(): CatalogItem[][] | Promise<CatalogItem[][]>;
  abstract validateSource(item: CatalogItem): void;
}
