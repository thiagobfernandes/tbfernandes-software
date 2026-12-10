"use client";

import { toast } from "sonner";

import { EntityFormDialog } from "@/components/shared/entity-form-dialog";
import { sprintSchema } from "@/features/tasks/schemas/sprint-schema";
import type { Sprint } from "@/features/tasks/types/sprint";
import { addDays } from "@/lib/dates";
import { workActions } from "@/lib/sample-data/store";

type SprintFormDialogProps = {
  projectId: string;
  sprint?: Sprint;
  defaultStartDate: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSaved?: (sprint: Sprint) => void;
};

export function SprintFormDialog({
  projectId,
  sprint,
  defaultStartDate,
  trigger,
  open,
  onOpenChange,
  onSaved,
}: SprintFormDialogProps) {
  return (
    <EntityFormDialog
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      title={sprint ? "Editar sprint" : "Nova sprint"}
      description="Um período curto do projeto com um objetivo e as tarefas que cabem nele."
      schema={sprintSchema}
      submitLabel={sprint ? "Salvar alterações" : "Criar sprint"}
      defaults={{
        name: sprint?.name ?? "",
        goal: sprint?.goal ?? "",
        startDate: sprint?.startDate ?? defaultStartDate,
        endDate: sprint?.endDate ?? addDays(defaultStartDate, 13),
      }}
      fields={[
        {
          name: "name",
          label: "Nome",
          type: "text",
          required: true,
          full: true,
        },
        {
          name: "goal",
          label: "Objetivo",
          type: "textarea",
          rows: 2,
          full: true,
          placeholder: "O que precisa estar pronto no fim da sprint",
        },
        { name: "startDate", label: "Início", type: "date", required: true },
        { name: "endDate", label: "Fim", type: "date", required: true },
      ]}
      onSubmit={(values) => {
        const data = { ...values, goal: values.goal || undefined, projectId };
        if (sprint) {
          workActions.updateSprint(sprint.id, data);
          toast.success("Sprint atualizada");
          onSaved?.({ ...sprint, ...data });
        } else {
          const created = workActions.addSprint(data);
          toast.success(`Sprint "${created.name}" criada`);
          onSaved?.(created);
        }
      }}
    />
  );
}
