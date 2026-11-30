import { ContentProvider } from '../application/content-provider';
import type { CatalogItem } from '../domain/course-content';
import { InvalidArgumentError } from '../../../common/domain';
import manifest from './mathematics.json';

/** Versioned, manually curated manifest bundled in the API and desktop build. */
export class MathProvider extends ContentProvider {
  readonly name = 'editorial';
  discover(): CatalogItem[][] {
    return [manifest as CatalogItem[]];
  }

  validateSource({ kind, metadata }: CatalogItem) {
    const ownText = !['video', 'external_resource'].includes(kind);
    if (ownText && metadata.source === 'TB Fernandes Software' && !metadata.url)
      return;
    if (
      kind === 'external_resource' &&
      metadata.source === 'Khan Academy' &&
      metadata.url?.startsWith('https://pt.khanacademy.org/math/')
    )
      return;
    if (kind === 'video' && this.approvedVideo(metadata)) return;
    throw new InvalidArgumentError(
      'Fonte ausente do catálogo editorial autorizado.',
    );
  }

  private approvedVideo(metadata: CatalogItem['metadata']) {
    return (
      metadata.embedProvider === 'youtube' &&
      metadata.source === 'Khan Academy Brasil' &&
      metadata.externalId === 'pSzlJX7DQl8' &&
      metadata.url === 'https://www.youtube.com/watch?v=' + metadata.externalId
    );
  }
}
