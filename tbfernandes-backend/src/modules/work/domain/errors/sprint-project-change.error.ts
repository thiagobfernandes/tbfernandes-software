import { BusinessRuleViolationError } from '../../../../common/domain';

export class SprintProjectChangeError extends BusinessRuleViolationError {
  constructor() {
    super('RN-41', 'A sprint não pode mudar de projeto');
  }
}
