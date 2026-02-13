import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique
} from 'typeorm';

@Entity({ name: 'friendships' })
@Unique(['userId', 'friendUid'])
export class FriendshipEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @Index()
  @Column({ name: 'friend_uid', type: 'varchar', length: 16 })
  friendUid!: string;

  @Column({ name: 'friend_nickname', type: 'varchar', length: 50, nullable: true })
  friendNickname!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

