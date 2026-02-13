import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FriendshipEntity } from '../entities/friendship.entity';
import { TransactionEntity } from '../entities/transaction.entity';
import { UserEntity } from '../entities/user.entity';
import { AddFriendDto } from './dto/add-friend.dto';

@Injectable()
export class FriendsService {
  constructor(
    @InjectRepository(FriendshipEntity)
    private readonly friendshipsRepository: Repository<FriendshipEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(TransactionEntity)
    private readonly transactionsRepository: Repository<TransactionEntity>
  ) {}

  async list(currentUid: string) {
    const currentUser = await this.usersRepository.findOne({ where: { uid: currentUid } });

    if (!currentUser) {
      throw new NotFoundException('用户不存在');
    }

    const friendships = await this.friendshipsRepository.find({
      where: { userId: currentUser.id },
      order: { createdAt: 'DESC' }
    });

    const counterpartyRows = await this.transactionsRepository
      .createQueryBuilder('t')
      .select(
        `DISTINCT CASE WHEN t.from_uid = :currentUid THEN t.to_uid ELSE t.from_uid END`,
        'counterparty_uid'
      )
      .where('t.from_uid = :currentUid OR t.to_uid = :currentUid', { currentUid })
      .getRawMany<{ counterparty_uid: string }>();

    const friendshipMap = new Map(friendships.map((item) => [item.friendUid, item]));

    for (const row of counterpartyRows) {
      const counterpartyUid = row.counterparty_uid;

      if (!counterpartyUid || counterpartyUid === currentUid || friendshipMap.has(counterpartyUid)) {
        continue;
      }

      const friend = await this.usersRepository.findOne({ where: { uid: counterpartyUid } });

      if (!friend) {
        continue;
      }

      const created = this.friendshipsRepository.create({
        userId: currentUser.id,
        friendUid: counterpartyUid,
        friendNickname: friend.nickname
      });
      const saved = await this.friendshipsRepository.save(created);
      friendshipMap.set(counterpartyUid, saved);
    }

    const mergedFriendships = Array.from(friendshipMap.values());

    const list = await Promise.all(
      mergedFriendships.map(async (friendship) => {
        const friend = await this.usersRepository.findOne({ where: { uid: friendship.friendUid } });
        const balance = await this.calculateBalance(currentUid, friendship.friendUid);
        const pendingCount = await this.transactionsRepository
          .createQueryBuilder('t')
          .where('t.from_uid = :friendUid AND t.to_uid = :currentUid AND t.status = :status', {
            friendUid: friendship.friendUid,
            currentUid,
            status: 'pending'
          })
          .getCount();
        const lastTransaction = await this.transactionsRepository
          .createQueryBuilder('t')
          .where(
            '((t.from_uid = :currentUid AND t.to_uid = :friendUid) OR (t.from_uid = :friendUid AND t.to_uid = :currentUid))',
            {
              currentUid,
              friendUid: friendship.friendUid
            }
          )
          .orderBy('t.created_at', 'DESC')
          .getOne();

        return {
          uid: friendship.friendUid,
          nickname: friendship.friendNickname ?? friend?.nickname ?? friendship.friendUid,
          avatar_url: friend?.avatarUrl ?? null,
          balance,
          pending_count: pendingCount,
          last_transaction_at: lastTransaction?.createdAt ?? null
        };
      })
    );

    return list.sort((left, right) => {
      if (left.last_transaction_at && right.last_transaction_at) {
        return new Date(right.last_transaction_at).getTime() - new Date(left.last_transaction_at).getTime();
      }

      if (left.last_transaction_at) {
        return -1;
      }

      if (right.last_transaction_at) {
        return 1;
      }

      return left.nickname.localeCompare(right.nickname, 'zh-CN');
    });
  }

  async add(currentUid: string, dto: AddFriendDto) {
    const currentUser = await this.usersRepository.findOne({ where: { uid: currentUid } });
    const targetUser = await this.usersRepository.findOne({ where: { uid: dto.friend_uid } });

    if (!currentUser) {
      throw new NotFoundException('用户不存在');
    }

    if (!targetUser) {
      throw new NotFoundException('好友不存在');
    }

    if (targetUser.uid === currentUid) {
      throw new BadRequestException('不能添加自己为好友');
    }

    const exists = await this.friendshipsRepository.findOne({
      where: { userId: currentUser.id, friendUid: dto.friend_uid }
    });

    if (exists) {
      throw new ConflictException('好友已存在');
    }

    const friendship = this.friendshipsRepository.create({
      userId: currentUser.id,
      friendUid: dto.friend_uid,
      friendNickname: dto.friend_nickname ?? targetUser.nickname
    });

    await this.friendshipsRepository.save(friendship);

    return {
      uid: targetUser.uid,
      nickname: friendship.friendNickname,
      avatar_url: targetUser.avatarUrl,
      balance: 0,
      pending_count: 0,
      last_transaction_at: null
    };
  }

  async remove(currentUid: string, friendUid: string) {
    const currentUser = await this.usersRepository.findOne({ where: { uid: currentUid } });

    if (!currentUser) {
      throw new NotFoundException('用户不存在');
    }

    const result = await this.friendshipsRepository.delete({
      userId: currentUser.id,
      friendUid
    });

    if (!result.affected) {
      throw new NotFoundException('好友关系不存在');
    }

    return {
      deleted: true
    };
  }

  async search(currentUid: string, keyword: string) {
    if (!keyword.trim()) {
      return [];
    }

    const currentUser = await this.usersRepository.findOne({ where: { uid: currentUid } });

    if (!currentUser) {
      throw new NotFoundException('用户不存在');
    }

    const users = await this.usersRepository
      .createQueryBuilder('u')
      .where('u.uid <> :currentUid', { currentUid })
      .andWhere('(u.uid ILIKE :keyword OR u.nickname ILIKE :keyword)', {
        keyword: `%${keyword}%`
      })
      .orderBy('u.created_at', 'DESC')
      .limit(20)
      .getMany();

    const existing = await this.friendshipsRepository.find({
      where: { userId: currentUser.id }
    });
    const existingSet = new Set(existing.map((item) => item.friendUid));

    return users
      .filter((user) => !existingSet.has(user.uid))
      .map((user) => ({
        uid: user.uid,
        nickname: user.nickname,
        avatar_url: user.avatarUrl
      }));
  }

  private async calculateBalance(fromUid: string, toUid: string): Promise<number> {
    const row = await this.transactionsRepository
      .createQueryBuilder('t')
      .select(
        `COALESCE(SUM(
          CASE
            WHEN t.from_uid = :fromUid AND t.to_uid = :toUid AND t.type = 'claim' THEN t.amount
            WHEN t.from_uid = :fromUid AND t.to_uid = :toUid AND t.type = 'pay' THEN -t.amount
            WHEN t.from_uid = :toUid AND t.to_uid = :fromUid AND t.type = 'claim' THEN -t.amount
            WHEN t.from_uid = :toUid AND t.to_uid = :fromUid AND t.type = 'pay' THEN t.amount
            ELSE 0
          END
        ), 0)`,
        'balance'
      )
      .where(
        '((t.from_uid = :fromUid AND t.to_uid = :toUid) OR (t.from_uid = :toUid AND t.to_uid = :fromUid)) AND t.status = :status',
        {
          fromUid,
          toUid,
          status: 'confirmed'
        }
      )
      .getRawOne<{ balance: string }>();

    return Number(row?.balance ?? 0);
  }

  private async sumAmount(whereSql: string, params: Record<string, unknown>): Promise<number> {
    const row = await this.transactionsRepository
      .createQueryBuilder('t')
      .select('COALESCE(SUM(t.amount), 0)', 'sum')
      .where(whereSql, params)
      .getRawOne<{ sum: string }>();

    return Number(row?.sum ?? 0);
  }
}
