import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FriendshipEntity } from '../entities/friendship.entity';
import { TransactionEntity } from '../entities/transaction.entity';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class SettlementService {
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionsRepository: Repository<TransactionEntity>,
    @InjectRepository(FriendshipEntity)
    private readonly friendshipsRepository: Repository<FriendshipEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>
  ) {}

  async overall(currentUid: string) {
    const currentUser = await this.usersRepository.findOne({ where: { uid: currentUid } });

    if (!currentUser) {
      throw new NotFoundException('用户不存在');
    }

    const [totalPaid, totalClaimed, netBalance, friendCount, pendingOutgoing, pendingIncoming] = await Promise.all([
      this.sumAmount(
        't.from_uid = :currentUid AND t.type = :type AND t.status = :status',
        { currentUid, type: 'pay', status: 'confirmed' }
      ),
      this.sumAmount(
        't.from_uid = :currentUid AND t.type = :type AND t.status = :status',
        { currentUid, type: 'claim', status: 'confirmed' }
      ),
      this.calculateBalance(currentUid),
      this.friendshipsRepository.count({ where: { userId: currentUser.id } }),
      this.transactionsRepository.count({
        where: {
          fromUid: currentUid,
          status: 'pending'
        }
      }),
      this.transactionsRepository.count({
        where: {
          toUid: currentUid,
          status: 'pending'
        }
      })
    ]);

    const activeRows = await this.transactionsRepository
      .createQueryBuilder('t')
      .select(
        `DISTINCT CASE WHEN t.from_uid = :currentUid THEN t.to_uid ELSE t.from_uid END`,
        'counterparty_uid'
      )
      .where('(t.from_uid = :currentUid OR t.to_uid = :currentUid) AND t.status = :status', {
        currentUid,
        status: 'confirmed'
      })
      .getRawMany<{ counterparty_uid: string }>();

    return {
      total_paid: totalPaid,
      total_claimed: totalClaimed,
      net_balance: netBalance,
      friend_count: friendCount,
      active_friend_count: activeRows.length,
      pending_outgoing: pendingOutgoing,
      pending_incoming: pendingIncoming
    };
  }

  async withUser(currentUid: string, targetUid: string) {
    const targetUser = await this.usersRepository.findOne({ where: { uid: targetUid } });

    if (!targetUser) {
      throw new NotFoundException('目标用户不存在');
    }

    const [totalPaid, totalClaimed, balance, pendingCount] = await Promise.all([
      this.sumAmount(
        't.from_uid = :currentUid AND t.to_uid = :targetUid AND t.type = :type AND t.status = :status',
        { currentUid, targetUid, type: 'pay', status: 'confirmed' }
      ),
      this.sumAmount(
        't.from_uid = :currentUid AND t.to_uid = :targetUid AND t.type = :type AND t.status = :status',
        { currentUid, targetUid, type: 'claim', status: 'confirmed' }
      ),
      this.calculatePairBalance(currentUid, targetUid),
      this.transactionsRepository
        .createQueryBuilder('t')
        .where('t.from_uid = :currentUid AND t.to_uid = :targetUid', { currentUid, targetUid })
        .andWhere('t.status = :status', { status: 'pending' })
        .getCount()
    ]);

    const pairQuery = this.transactionsRepository
      .createQueryBuilder('t')
      .where(
        '(t.from_uid = :currentUid AND t.to_uid = :targetUid) OR (t.from_uid = :targetUid AND t.to_uid = :currentUid)',
        { currentUid, targetUid }
      );

    const transactionCount = await pairQuery.clone().getCount();
    const firstTransaction = await pairQuery.clone().orderBy('t.created_at', 'ASC').getOne();
    const lastTransaction = await pairQuery.clone().orderBy('t.created_at', 'DESC').getOne();

    return {
      uid: targetUser.uid,
      nickname: targetUser.nickname,
      avatar_url: targetUser.avatarUrl,
      balance,
      total_paid: totalPaid,
      total_claimed: totalClaimed,
      pending_count: pendingCount,
      transaction_count: transactionCount,
      first_transaction_at: firstTransaction?.createdAt ?? null,
      last_transaction_at: lastTransaction?.createdAt ?? null
    };
  }

  private async sumAmount(whereSql: string, params: Record<string, unknown>): Promise<number> {
    const row = await this.transactionsRepository
      .createQueryBuilder('t')
      .select('COALESCE(SUM(t.amount), 0)', 'sum')
      .where(whereSql, params)
      .getRawOne<{ sum: string }>();

    return Number(row?.sum ?? 0);
  }

  private async calculateBalance(currentUid: string): Promise<number> {
    const row = await this.transactionsRepository
      .createQueryBuilder('t')
      .select(
        `COALESCE(SUM(
          CASE
            WHEN t.from_uid = :currentUid AND t.type = 'claim' THEN t.amount
            WHEN t.from_uid = :currentUid AND t.type = 'pay' THEN -t.amount
            WHEN t.to_uid = :currentUid AND t.type = 'claim' THEN -t.amount
            WHEN t.to_uid = :currentUid AND t.type = 'pay' THEN t.amount
            ELSE 0
          END
        ), 0)`,
        'balance'
      )
      .where('(t.from_uid = :currentUid OR t.to_uid = :currentUid) AND t.status = :status', {
        currentUid,
        status: 'confirmed'
      })
      .getRawOne<{ balance: string }>();

    return Number(row?.balance ?? 0);
  }

  private async calculatePairBalance(currentUid: string, targetUid: string): Promise<number> {
    const row = await this.transactionsRepository
      .createQueryBuilder('t')
      .select(
        `COALESCE(SUM(
          CASE
            WHEN t.from_uid = :currentUid AND t.to_uid = :targetUid AND t.type = 'claim' THEN t.amount
            WHEN t.from_uid = :currentUid AND t.to_uid = :targetUid AND t.type = 'pay' THEN -t.amount
            WHEN t.from_uid = :targetUid AND t.to_uid = :currentUid AND t.type = 'claim' THEN -t.amount
            WHEN t.from_uid = :targetUid AND t.to_uid = :currentUid AND t.type = 'pay' THEN t.amount
            ELSE 0
          END
        ), 0)`,
        'balance'
      )
      .where(
        '((t.from_uid = :currentUid AND t.to_uid = :targetUid) OR (t.from_uid = :targetUid AND t.to_uid = :currentUid)) AND t.status = :status',
        {
          currentUid,
          targetUid,
          status: 'confirmed'
        }
      )
      .getRawOne<{ balance: string }>();

    return Number(row?.balance ?? 0);
  }
}
