import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type TransactionType = 'pay' | 'claim';
export type TransactionStatus = 'pending' | 'confirmed' | 'rejected';

@Entity({ name: 'transactions' })
export class TransactionEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'from_uid', type: 'varchar', length: 16 })
  fromUid!: string;

  @Index()
  @Column({ name: 'to_uid', type: 'varchar', length: 16 })
  toUid!: string;

  @Column({ name: 'type', type: 'varchar', length: 20 })
  type!: TransactionType;

  @Column({ name: 'amount', type: 'int' })
  amount!: number;

  @Column({ name: 'reason', type: 'varchar', length: 255 })
  reason!: string;

  @Column({ name: 'status', type: 'varchar', length: 20, default: 'pending' })
  status!: TransactionStatus;

  @Column({ name: 'decided_by_uid', type: 'varchar', length: 16, nullable: true })
  decidedByUid!: string | null;

  @Column({ name: 'decision_note', type: 'varchar', length: 255, nullable: true })
  decisionNote!: string | null;

  @Column({ name: 'decided_at', type: 'timestamp', nullable: true })
  decidedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
