import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { FriendshipEntity } from '../entities/friendship.entity';
import {
  TransactionEntity,
  TransactionStatus,
  TransactionType
} from '../entities/transaction.entity';
import { UserEntity } from '../entities/user.entity';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { DecideTransactionDto } from './dto/decide-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionsRepository: Repository<TransactionEntity>,
    @InjectRepository(FriendshipEntity)
    private readonly friendshipsRepository: Repository<FriendshipEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>
  ) {}

  async pay(currentUid: string, dto: CreateTransactionDto) {
    return this.create(currentUid, 'pay', dto);
  }

  async claim(currentUid: string, dto: CreateTransactionDto) {
    return this.create(currentUid, 'claim', dto);
  }

  async confirm(currentUid: string, id: number, dto: DecideTransactionDto) {
    const transaction = await this.transactionsRepository.findOne({ where: { id } });

    if (!transaction) {
      throw new NotFoundException('交易请求不存在');
    }

    if (transaction.toUid !== currentUid) {
      throw new ForbiddenException('只有接收方可以确认该请求');
    }

    if (transaction.status !== 'pending') {
      throw new BadRequestException('该请求已处理，无法再次确认');
    }

    const fromUser = await this.usersRepository.findOne({ where: { uid: transaction.fromUid } });
    const toUser = await this.usersRepository.findOne({ where: { uid: transaction.toUid } });

    if (fromUser && toUser) {
      await this.ensureFriendship(fromUser.id, toUser.uid, toUser.nickname);
      await this.ensureFriendship(toUser.id, fromUser.uid, fromUser.nickname);
    }

    transaction.status = 'confirmed';
    transaction.decidedByUid = currentUid;
    transaction.decisionNote = dto.note?.trim() || null;
    transaction.decidedAt = new Date();

    const saved = await this.transactionsRepository.save(transaction);
    return this.formatTransaction(saved, currentUid);
  }

  async reject(currentUid: string, id: number, dto: DecideTransactionDto) {
    const transaction = await this.transactionsRepository.findOne({ where: { id } });

    if (!transaction) {
      throw new NotFoundException('交易请求不存在');
    }

    if (transaction.toUid !== currentUid) {
      throw new ForbiddenException('只有接收方可以拒绝该请求');
    }

    if (transaction.status !== 'pending') {
      throw new BadRequestException('该请求已处理，无法再次拒绝');
    }

    transaction.status = 'rejected';
    transaction.decidedByUid = currentUid;
    transaction.decisionNote = dto.note?.trim() || null;
    transaction.decidedAt = new Date();

    const saved = await this.transactionsRepository.save(transaction);
    return this.formatTransaction(saved, currentUid);
  }

  async list(currentUid: string, page: number, limit: number, status?: TransactionStatus) {
    const safePage = page > 0 ? page : 1;
    const safeLimit = limit > 0 && limit <= 100 ? limit : 20;

    const queryBuilder = this.transactionsRepository
      .createQueryBuilder('t')
      .where('t.from_uid = :uid OR t.to_uid = :uid', { uid: currentUid })
      .orderBy('t.created_at', 'DESC');

    if (status) {
      queryBuilder.andWhere('t.status = :status', { status });
    }

    const [items, total] = await queryBuilder
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();

    const transactions = await this.mapTransactions(items, currentUid);

    return {
      total,
      page: safePage,
      limit: safeLimit,
      transactions
    };
  }

  async pendingConfirmations(currentUid: string) {
    const items = await this.transactionsRepository.find({
      where: {
        toUid: currentUid,
        status: 'pending'
      },
      order: {
        createdAt: 'DESC'
      },
      take: 50
    });

    const transactions = await this.mapTransactions(items, currentUid);

    return {
      total: transactions.length,
      transactions
    };
  }

  async listByUid(currentUid: string, targetUid: string, status?: TransactionStatus) {
    const queryBuilder = this.transactionsRepository
      .createQueryBuilder('t')
      .where(
        '(t.from_uid = :currentUid AND t.to_uid = :targetUid) OR (t.from_uid = :targetUid AND t.to_uid = :currentUid)',
        {
          currentUid,
          targetUid
        }
      )
      .orderBy('t.created_at', 'DESC');

    if (status) {
      queryBuilder.andWhere('t.status = :status', { status });
    }

    const [items, total] = await queryBuilder.getManyAndCount();

    const targetUser = await this.usersRepository.findOne({ where: { uid: targetUid } });

    return {
      total,
      transactions: items.map((item) => ({
        id: item.id,
        type: item.type,
        status: item.status,
        amount: item.amount,
        reason: item.reason,
        decision_note: item.decisionNote,
        decided_at: item.decidedAt,
        counterparty: {
          uid: targetUid,
          nickname: targetUser?.nickname ?? targetUid,
          avatar_url: targetUser?.avatarUrl ?? null
        },
        direction: this.resolveDirection(item, currentUid),
        can_confirm: item.toUid === currentUid && item.status === 'pending',
        can_reject: item.toUid === currentUid && item.status === 'pending',
        created_at: item.createdAt
      }))
    };
  }

  private async create(currentUid: string, type: TransactionType, dto: CreateTransactionDto) {
    const currentUser = await this.usersRepository.findOne({ where: { uid: currentUid } });
    const targetUser = await this.usersRepository.findOne({ where: { uid: dto.to_uid } });

    if (!currentUser) {
      throw new NotFoundException('当前用户不存在');
    }

    if (!targetUser) {
      throw new NotFoundException('目标用户不存在');
    }

    if (dto.to_uid === currentUid) {
      throw new BadRequestException('不能给自己发起交易');
    }

    await this.ensureFriendship(currentUser.id, targetUser.uid, targetUser.nickname);
    await this.ensureFriendship(targetUser.id, currentUser.uid, currentUser.nickname);

    const transaction = this.transactionsRepository.create({
      fromUid: currentUid,
      toUid: dto.to_uid,
      type,
      amount: dto.amount,
      reason: dto.reason.trim(),
      status: 'pending',
      decidedByUid: null,
      decisionNote: null,
      decidedAt: null
    });

    const saved = await this.transactionsRepository.save(transaction);
    return this.formatTransaction(saved, currentUid);
  }

  private async mapTransactions(items: TransactionEntity[], currentUid: string) {
    const counterpartyUids = Array.from(
      new Set(items.map((item) => (item.fromUid === currentUid ? item.toUid : item.fromUid)))
    );
    const counterparties = counterpartyUids.length
      ? await this.usersRepository.findBy({ uid: In(counterpartyUids) })
      : [];
    const counterpartyMap = new Map(counterparties.map((user) => [user.uid, user]));

    return items.map((item) => this.formatTransaction(item, currentUid, counterpartyMap));
  }

  private formatTransaction(
    transaction: TransactionEntity,
    viewerUid: string,
    counterpartyMap?: Map<string, UserEntity>
  ) {
    const counterpartyUid = transaction.fromUid === viewerUid ? transaction.toUid : transaction.fromUid;
    const counterparty = counterpartyMap?.get(counterpartyUid);

    return {
      id: transaction.id,
      from_uid: transaction.fromUid,
      to_uid: transaction.toUid,
      type: transaction.type,
      status: transaction.status,
      amount: transaction.amount,
      reason: transaction.reason,
      decision_note: transaction.decisionNote,
      decided_at: transaction.decidedAt,
      counterparty: {
        uid: counterpartyUid,
        nickname: counterparty?.nickname ?? counterpartyUid,
        avatar_url: counterparty?.avatarUrl ?? null
      },
      direction: this.resolveDirection(transaction, viewerUid),
      can_confirm: transaction.toUid === viewerUid && transaction.status === 'pending',
      can_reject: transaction.toUid === viewerUid && transaction.status === 'pending',
      created_at: transaction.createdAt
    };
  }

  private resolveDirection(transaction: TransactionEntity, viewerUid: string) {
    if (transaction.fromUid === viewerUid) {
      return transaction.type === 'claim' ? 'outgoing' : 'incoming';
    }

    return transaction.type === 'claim' ? 'incoming' : 'outgoing';
  }

  private async ensureFriendship(userId: number, friendUid: string, fallbackNickname: string) {
    const exists = await this.friendshipsRepository.findOne({
      where: {
        userId,
        friendUid
      }
    });

    if (exists) {
      return;
    }

    const friendship = this.friendshipsRepository.create({
      userId,
      friendUid,
      friendNickname: fallbackNickname
    });

    await this.friendshipsRepository.save(friendship);
  }
}
