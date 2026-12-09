export interface MaterialInput {
  title: string;
  description: string;
  kind: string;
  discipline: string;
  subject: string;
  tags: string;
  course?: string;
  note?: string;
  url?: string;
}

export type Details = Pick<
  MaterialInput,
  'title' | 'description' | 'discipline' | 'subject' | 'tags'
> & { course: string | null };
export type Upload = { buffer: Buffer; originalname: string };
export type MaterialAsset = {
  mime: string;
  data: Buffer;
  filename?: string;
  thumbnail?: Buffer;
};
export abstract class MaterialRenderer {
  abstract render(kind: string, file: Upload): Promise<MaterialAsset[]>;
}
export abstract class StudyMaterialRepository {
  abstract list(owner: string): Promise<unknown[]>;
  abstract find(owner: string, id: string): Promise<{ id: string } | undefined>;
  abstract insert(
    owner: string,
    id: string,
    input: MaterialInput,
    file: Upload | undefined,
    pages: MaterialAsset[],
  ): Promise<{ id: string } | undefined>;
  abstract edit(owner: string, id: string, input: Details): Promise<void>;
  abstract remove(owner: string, id: string): Promise<void>;
  abstract links(owner: string, id: string): Promise<unknown[]>;
  abstract backlinks(owner: string, note: string): Promise<unknown[]>;
  abstract link(
    owner: string,
    id: string,
    note: string,
    page: number | null,
  ): Promise<void>;
  abstract unlink(
    owner: string,
    id: string,
    note: string,
    page: number | null,
  ): Promise<void>;
  abstract progress(owner: string, id: string, page: number): Promise<void>;
  abstract asset(
    owner: string,
    id: string,
    page?: number,
    thumbnail?: boolean,
  ): Promise<MaterialAsset>;
}
