import {
  BusinessRuleViolationError,
  InvalidArgumentError,
} from '../../../../common/domain';
import { Sprint, SprintDetails } from './sprint';

const details = (overrides: Partial<SprintDetails> = {}): SprintDetails => ({
  projectId: 'project-1',
  name: ' Fase 1 ',
  goal: null,
  startDate: '2026-12-10',
  endDate: '2026-12-23',
  ...overrides,
});

describe('Sprint', () => {
  it('trims the name and keeps the dates', () => {
    const sprint = Sprint.create('s1', 'owner', details());
    expect(sprint.details).toEqual({
      projectId: 'project-1',
      name: 'Fase 1',
      goal: null,
      startDate: '2026-12-10',
      endDate: '2026-12-23',
    });
  });

  it('refuses an end before the start (RN-02)', () => {
    expect(() =>
      Sprint.create('s1', 'owner', details({ endDate: '2026-12-01' })),
    ).toThrow(BusinessRuleViolationError);
  });

  it('requires a name and both dates', () => {
    expect(() => Sprint.create('s1', 'owner', details({ name: ' ' }))).toThrow(
      InvalidArgumentError,
    );
    expect(() =>
      Sprint.create(
        's1',
        'owner',
        details({ startDate: null as unknown as string }),
      ),
    ).toThrow(InvalidArgumentError);
  });

  it('derives the phase from the dates', () => {
    const sprint = Sprint.create('s1', 'owner', details());
    expect(sprint.phaseOn('2026-12-09')).toBe('PLANNED');
    expect(sprint.phaseOn('2026-12-10')).toBe('ACTIVE');
    expect(sprint.phaseOn('2026-12-23')).toBe('ACTIVE');
    expect(sprint.phaseOn('2026-12-24')).toBe('CLOSED');
  });

  it('keeps the project when updated', () => {
    const sprint = Sprint.create('s1', 'owner', details());
    sprint.update({
      name: 'Fase 1b',
      goal: 'Álgebra',
      startDate: '2026-12-11',
      endDate: '2026-12-24',
    });
    expect(sprint.details.projectId).toBe('project-1');
    expect(sprint.details.goal).toBe('Álgebra');
  });
});
