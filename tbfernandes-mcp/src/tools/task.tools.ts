import { z } from 'zod';

import { definedFields } from './defined-fields.ts';
import {
  defineTool,
  type ToolContext,
  type ToolRegistration,
} from './define-tool.ts';
import { isoDate, taskPriority, taskStatus, uuid } from './schemas.ts';

const taskTitle = z.string().min(1).max(200);
const taskDescription = z.string().max(5000);
const taskTag = z.string().max(40);
const doneCriteria = z.string().max(1000);

const checklistItem = z.object({
  id: uuid.optional(),
  title: z.string().min(1).max(200),
  done: z.boolean().optional(),
});

const taskFields = {
  description: taskDescription.optional(),
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  tag: taskTag.optional(),
  startDate: isoDate.optional(),
  dueDate: isoDate.optional(),
  doneCriteria: doneCriteria.optional(),
  checklistItems: z.array(checklistItem).optional(),
};

type TaskBody = Record<string, unknown>;

export function taskTools(context: ToolContext): ToolRegistration[] {
  return [
    listTasks(context),
    getTask(context),
    createTask(context),
    updateTask(context),
    changeTaskStatus(context),
    deleteTask(context),
    listProjects(context),
    listSprints(context),
  ];
}

function listTasks({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'list_tasks',
    description:
      'Lista tarefas, com filtros opcionais por projeto, sprint, status e prazo. overdue=true traz só as tarefas abertas com prazo vencido.',
    input: {
      projectId: uuid.optional(),
      sprintId: uuid.optional(),
      status: taskStatus.optional(),
      dueFrom: isoDate.optional(),
      dueTo: isoDate.optional(),
      overdue: z.boolean().optional(),
    },
    run: async ({ overdue, ...filters }) =>
      (
        await api.list('/tasks', {
          ...filters,
          overdue: overdue ? 'true' : undefined,
        })
      ).items,
  });
}

function getTask({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'get_task',
    description: 'Lê uma tarefa completa pelo id.',
    input: { id: uuid },
    run: ({ id }) => api.get(`/tasks/${id}`),
  });
}

function createTask({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'create_task',
    description:
      'Cria uma tarefa. Sem status ela nasce em backlog (envie status="todo" para a fila). sprintId só vale junto com projectId; dueDate não pode ser antes de startDate.',
    input: {
      title: taskTitle,
      ...taskFields,
      projectId: uuid.optional(),
      sprintId: uuid.optional(),
      goalId: uuid.optional(),
    },
    run: (fields) => api.post('/tasks', definedFields(fields)),
  });
}

function updateTask({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'update_task',
    description:
      'Edita uma tarefa. Campos omitidos são mantidos; checklistItems substitui a lista inteira. Use null em projectId, sprintId ou goalId para desvincular.',
    input: {
      id: uuid,
      title: taskTitle.optional(),
      ...taskFields,
      projectId: uuid.nullable().optional(),
      sprintId: uuid.nullable().optional(),
      goalId: uuid.nullable().optional(),
    },
    run: async ({ id, ...changes }) => {
      const current = await api.get<TaskBody>(`/tasks/${id}`);
      return api.put(
        `/tasks/${id}`,
        withoutDerivedProgress({ ...current, ...definedFields(changes) }),
      );
    },
  });
}

// With itemized checklistItems the GET returns the progress computed from them;
// sending it back would store a stale aggregate.
function withoutDerivedProgress(body: TaskBody): TaskBody {
  const items = body['checklistItems'];
  if (!Array.isArray(items) || items.length === 0) return body;
  return Object.fromEntries(
    Object.entries(body).filter(([key]) => key !== 'checklist'),
  );
}

function changeTaskStatus({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'change_task_status',
    description:
      'Muda só o status de uma tarefa. Uma tarefa bloqueada (blocked) precisa ser desbloqueada antes de ir para done.',
    input: { id: uuid, status: taskStatus },
    run: ({ id, status }) => api.patch(`/tasks/${id}/status`, { status }),
  });
}

function deleteTask({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'delete_task',
    description:
      'Exclui uma tarefa definitivamente. Só use quando o usuário pedir.',
    input: { id: uuid },
    run: async ({ id }) => {
      await api.delete(`/tasks/${id}`);
      return { deleted: id };
    },
  });
}

function listProjects({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'list_projects',
    description:
      'Lista projetos, opcionalmente de uma empresa. Use para achar o projectId pelo nome.',
    input: { companyId: uuid.optional() },
    run: async ({ companyId }) =>
      (await api.list('/projects', { companyId })).items,
  });
}

function listSprints({ api }: ToolContext): ToolRegistration {
  return defineTool({
    name: 'list_sprints',
    description:
      'Lista sprints, opcionalmente de um projeto. Use para achar o sprintId.',
    input: { projectId: uuid.optional() },
    run: async ({ projectId }) =>
      (await api.list('/sprints', { projectId })).items,
  });
}
