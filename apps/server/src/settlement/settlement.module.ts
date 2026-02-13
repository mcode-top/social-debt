import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FriendshipEntity } from '../entities/friendship.entity';
import { TransactionEntity } from '../entities/transaction.entity';
import { UserEntity } from '../entities/user.entity';
import { SettlementController } from './settlement.controller';
import { SettlementService } from './settlement.service';

@Module({
  imports: [TypeOrmModule.forFeature([TransactionEntity, FriendshipEntity, UserEntity])],
  controllers: [SettlementController],
  providers: [SettlementService]
})
export class SettlementModule {}

