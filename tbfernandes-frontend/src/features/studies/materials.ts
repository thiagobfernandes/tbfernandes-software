import { apiFetch } from "@/lib/api/client";
export const materialRoot = "/api/v1/study-materials";
export const formats = {
  pdf: "Documento PDF",
  slides: "Apresentação em PDF",
  pptx: "Apresentação PPTX",
  image: "Imagem",
  link: "Link externo",
  note: "Nota de Conhecimento",
};
export type MaterialKind = keyof typeof formats;
export const presentationKinds: MaterialKind[] = ["slides", "pptx"];
export type Material = {
  id: string;
  title: string;
  description: string;
  kind: MaterialKind;
  discipline: string;
  subject: string;
  tags: string[];
  course: string | null;
  url: string | null;
  filename: string | null;
  lastPage: number;
  pages: number;
};
export type NoteLink = { note: string; page: number | null };
export type Reference = {
  context?: string;
  course?: string;
  id: string;
  title: string;
  page: number | null;
};
export const materialHref = (
  id: string,
  page?: number | null,
  presentations = false,
) =>
  "/studies?tab=" +
  (presentations ? "presentations" : "materials") +
  "&material=" +
  id +
  (page ? "&page=" + page : "");
export const materialList = () => apiFetch<Material[]>(materialRoot);
