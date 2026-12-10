import { Column, Entity } from 'typeorm';
import { AuditedEntity } from '../../../../infrastructure/database/audited.entity';

@Entity({ schema: 'work', name: 'sprint' })
export class SprintEntity extends AuditedEntity {
  @Column('uuid')
  projectId: string;

  @Column('varchar')
  name: string;

  @Column('varchar', { nullable: true })
  goal: string | null;

  @Column('date')
  startDate: string;

  @Column('date')
  endDate: string;
}
