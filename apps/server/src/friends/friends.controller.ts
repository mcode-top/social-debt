import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUser } from '../shared/current-user.decorator';
import { JwtAuthGuard } from '../shared/jwt-auth.guard';
import { AddFriendDto } from './dto/add-friend.dto';
import { FriendsService } from './friends.service';

@UseGuards(JwtAuthGuard)
@Controller('friends')
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get()
  async list(@CurrentUser() user: JwtUser) {
    const friends = await this.friendsService.list(user.uid);
    return { friends };
  }

  @Get('search')
  async search(@CurrentUser() user: JwtUser, @Query('q') keyword = '') {
    const users = await this.friendsService.search(user.uid, keyword);
    return { users };
  }

  @Post()
  async add(@CurrentUser() user: JwtUser, @Body() dto: AddFriendDto) {
    return this.friendsService.add(user.uid, dto);
  }

  @Delete(':uid')
  async remove(@CurrentUser() user: JwtUser, @Param('uid') uid: string) {
    return this.friendsService.remove(user.uid, uid);
  }
}

