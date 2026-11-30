import type {
  CatalogItem,
  PersonalContent,
  ContentKind,
  ContentMetadata,
} from './course-content';

export interface Playback {
  id: string;
  sequence: number;
  seconds: number;
  watched: number;
}
export interface Activity {
  id: string;
  seconds: number;
  completed: boolean;
}
export abstract class CourseRepository {
  abstract importItem(
    provider: string,
    item: CatalogItem,
    order: number,
  ): Promise<void>;
  abstract logImport(
    owner: string,
    provider: string,
    imported: number,
    failed: number,
  ): Promise<void>;
  abstract library(owner: string): Promise<unknown>;
  abstract noteLinks(
    owner: string,
    content: string,
  ): Promise<{ note: string; page: null }[]>;
  abstract setNoteLink(
    owner: string,
    content: string,
    note: string,
    link: boolean,
  ): Promise<void>;
  abstract saveContent(
    owner: string,
    id: string,
    input: PersonalContent,
  ): Promise<void>;
  abstract archive(owner: string, id: string, archived: boolean): Promise<void>;
  abstract resource(
    owner: string,
    id: string,
    kinds: ContentKind[],
  ): Promise<ContentMetadata>;
  abstract visit(
    owner: string,
    lesson: string,
    activity: Activity,
  ): Promise<void>;
  abstract position(
    owner: string,
    resource: string,
    playback: Playback,
  ): Promise<void>;
  abstract attempt(
    owner: string,
    resource: string,
    id: string,
    answer: string,
    correct: boolean,
    seconds: number,
  ): Promise<boolean>;
}
