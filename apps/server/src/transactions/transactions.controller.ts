import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards
} from '@nestjs/common';
import { CurrentUser, JwtUser } from '../shared/current-user.decorator';
import { JwtAuthGuard } from '../shared/jwt-auth.guard';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { DecideTransactionDto } from './dto/decide-transaction.dto';
import { TransactionsService } from './transactions.service';

@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('pay')
  async pay(@CurrentUser() user: JwtUser, @Body() dto: CreateTransactionDto) {
    return this.transactionsService.pay(user.uid, dto);
  }

  @Post('claim')
  async claim(@CurrentUser() user: JwtUser, @Body() dto: CreateTransactionDto) {
    return this.transactionsService.claim(user.uid, dto);
  }

  @Post(':id/confirm')
  async confirm(
    @CurrentUser() user: JwtUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: DecideTransactionDto
  ) {
    return this.transactionsService.confirm(user.uid, id, dto);
  }

  @Post(':id/reject')
  async reject(
    @CurrentUser() user: JwtUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: DecideTransactionDto
  ) {
    return this.transactionsService.reject(user.uid, id, dto);
  }

  @Get('pending/confirmations')
  async pendingConfirmations(@CurrentUser() user: JwtUser) {
    return this.transactionsService.pendingConfirmations(user.uid);
  }

  @Get()
  async list(
    @CurrentUser() user: JwtUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('status') status?: 'pending' | 'confirmed' | 'rejected'
  ) {
    return this.transactionsService.list(user.uid, Number(page), Number(limit), status);
  }

  @Get(':uid')
  async listByUid(
    @CurrentUser() user: JwtUser,
    @Param('uid') uid: string,
    @Query('status') status?: 'pending' | 'confirmed' | 'rejected'
  ) {
    return this.transactionsService.listByUid(user.uid, uid, status);
  }
}
