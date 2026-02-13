import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FriendshipEntity } from '../entities/friendship.entity';
import { TransactionEntity } from '../entities/transaction.entity';
import { UserEntity } from '../entities/user.entity';
import { FriendsController } from './friends.controller';
import { FriendsService } from './friends.service';

@Module({
  imports: [TypeOrmModule.forFeature([FriendshipEntity, UserEntity, TransactionEntity])],
  controllers: [FriendsController],
  providers: [FriendsService]
})
export class FriendsModule {}

