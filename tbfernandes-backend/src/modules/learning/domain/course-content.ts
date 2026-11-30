import { InvalidArgumentError } from '../../../common/domain';

export type ContentKind =
  | 'course'
  | 'unit'
  | 'topic'
  | 'lesson'
  | 'article'
  | 'exercise'
  | 'video'
  | 'external_resource'
  | 'quiz';
export interface ContentMetadata {
  description: string;
  language: string;
  source: string;
  url?: string;
  externalId?: string;
  embedProvider?: 'youtube';
  license?: string;
  duration?: number;
  formula?: string;
  choices?: string[];
  answer?: string;
  hint?: string;
  explanation?: string;
  prerequisite?: string;
}
export interface CatalogItem {
  key: string;
  parent?: string;
  title: string;
  kind: ContentKind;
  metadata: ContentMetadata;
}

export interface PersonalContent {
  kind: ContentKind;
  parent: string | null;
  title: string;
  description: string;
  order: number;
  url?: string;
  answer?: string;
  material?: string;
}

function youtubeId(address: string) {
  const url = new URL(address);
  let externalId: string | null = null;
  if (url.hostname === 'youtu.be') externalId = url.pathname.slice(1);
  if (
    ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)
  )
    externalId =
      url.searchParams.get('v') ??
      url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1] ??
      null;
  return externalId;
}

export function personalMetadata(input: PersonalContent): ContentMetadata {
  const metadata: ContentMetadata = {
    description: input.description,
    language: 'pt-BR',
    source: 'Pessoal',
    url: input.url,
    answer: input.answer,
  };
  if (input.kind === 'external_resource' && !input.url && !input.material)
    throw new InvalidArgumentError(
      'Selecione um material ou informe um endereço externo.',
    );
  if (input.kind !== 'video') return metadata;
  if (!input.url)
    throw new InvalidArgumentError('Informe o endereço do vídeo.');
  const externalId = youtubeId(input.url);
  if (externalId && /^[a-zA-Z0-9_-]{11}$/.test(externalId)) {
    metadata.externalId = externalId;
    metadata.embedProvider = 'youtube';
    metadata.url = 'https://www.youtube.com/watch?v=' + externalId;
  }
  return metadata;
}

export const parentKinds: Partial<Record<ContentKind, ContentKind>> = {
  unit: 'course',
  topic: 'unit',
  lesson: 'topic',
  article: 'lesson',
  exercise: 'lesson',
  quiz: 'lesson',
  video: 'lesson',
  external_resource: 'lesson',
};

function validateSource(item: CatalogItem) {
  const meta = item.metadata;
  if (!meta.source.trim() || !meta.description.trim())
    throw new InvalidArgumentError('A fonte e a descrição são obrigatórias.');
  if (meta.url && new URL(meta.url).protocol !== 'https:')
    throw new InvalidArgumentError('A fonte deve usar HTTPS.');
}
function validateExercise(item: CatalogItem) {
  const meta = item.metadata;
  if (
    (item.kind === 'exercise' || item.kind === 'quiz') &&
    !meta.answer?.trim()
  )
    throw new InvalidArgumentError('Exercício sem gabarito.');
  if (meta.choices && !meta.choices.includes(meta.answer ?? ''))
    throw new InvalidArgumentError('Gabarito fora das alternativas.');
}
export function validateCatalog(items: CatalogItem[]) {
  if (items.length === 0 || items[0].kind !== 'course')
    throw new InvalidArgumentError('O catálogo deve começar por um curso.');
  const seen = new Map<string, ContentKind>();
  for (const item of items) {
    if (
      !item.title.trim() ||
      !item.metadata.language ||
      !item.key ||
      seen.has(item.key)
    )
      throw new InvalidArgumentError(
        'Título, idioma ou chave de catálogo inválidos.',
      );
    if (!validParent(item, seen))
      throw new InvalidArgumentError('A hierarquia do catálogo é inválida.');
    validateSource(item);
    validateExercise(item);
    seen.set(item.key, item.kind);
  }
}
function validParent(item: CatalogItem, seen: Map<string, ContentKind>) {
  if (
    item.metadata.prerequisite &&
    seen.get(item.metadata.prerequisite) !== 'lesson'
  )
    return false;
  return item.kind === 'course'
    ? item.parent === undefined && seen.size === 0
    : item.kind in parentKinds &&
        seen.get(item.parent ?? '') === parentKinds[item.kind];
}

export function gradeAnswer(metadata: ContentMetadata, input: string) {
  if (metadata.choices)
    return metadata.choices.includes(input) && input === metadata.answer;
  const decimal = normalizeDecimal(input);
  return (
    decimal !== null && decimal === normalizeDecimal(metadata.answer ?? '')
  );
}

function normalizeDecimal(input: string) {
  const match = /^([+-]?)(\d+)(?:[.,](\d+))?$/.exec(input.trim());
  if (!match) return null;
  const integer = match[2].replace(/^0+(?=\d)/, '');
  const fraction = (match[3] ?? '').replace(/0+$/, '');
  const sign = match[1] === '-' && (integer !== '0' || fraction) ? '-' : '';
  return sign + integer + (fraction ? '.' + fraction : '');
}
