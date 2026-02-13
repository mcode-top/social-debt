import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUser } from '../shared/current-user.decorator';
import { JwtAuthGuard } from '../shared/jwt-auth.guard';
import { SettlementService } from './settlement.service';

@UseGuards(JwtAuthGuard)
@Controller('settlement')
export class SettlementController {
  constructor(private readonly settlementService: SettlementService) {}

  @Get('overall')
  async overall(@CurrentUser() user: JwtUser) {
    return this.settlementService.overall(user.uid);
  }

  @Get(':uid')
  async withUser(@CurrentUser() user: JwtUser, @Param('uid') uid: string) {
    return this.settlementService.withUser(user.uid, uid);
  }
}

