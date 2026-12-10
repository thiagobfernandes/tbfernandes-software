import { z } from "zod";

export const sprintSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome").max(120),
    goal: z.string().trim().max(500),
    startDate: z.iso.date("Informe o início"),
    endDate: z.iso.date("Informe o fim"),
  })
  .refine((value) => value.endDate >= value.startDate, {
    path: ["endDate"],
    message: "O fim deve ser igual ou posterior ao início",
  });

export type SprintFormValues = z.infer<typeof sprintSchema>;
