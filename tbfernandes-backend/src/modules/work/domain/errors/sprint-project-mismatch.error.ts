import { BusinessRuleViolationError } from '../../../../common/domain';

export class SprintProjectMismatchError extends BusinessRuleViolationError {
  constructor() {
    super('RN-40', 'A tarefa só pode entrar numa sprint do mesmo projeto');
  }
}
