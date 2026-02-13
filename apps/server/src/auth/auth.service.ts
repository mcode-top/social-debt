import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { UserEntity } from '../entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService
  ) {}

  async register(dto: RegisterDto) {
    const nickname = dto.nickname.trim();
    const existed = await this.usersService.findByNickname(nickname);

    if (existed) {
      throw new ConflictException('昵称已被使用，请更换昵称');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.usersService.create({
      nickname,
      passwordHash,
      avatarUrl: dto.avatar_url?.trim() || null
    });

    return this.buildAuthResult(user);
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();
    let user = await this.usersService.findByUid(identifier);

    if (!user) {
      user = await this.usersService.findByNickname(identifier);
    }

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('账号或密码错误');
    }

    return this.buildAuthResult(user);
  }

  async me(uid: string) {
    const user = await this.usersService.findByUid(uid);

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return {
      uid: user.uid,
      nickname: user.nickname,
      avatar_url: user.avatarUrl
    };
  }

  async updateProfile(uid: string, dto: UpdateProfileDto) {
    if (!dto.nickname && !dto.avatar_url) {
      throw new BadRequestException('至少更新一个字段');
    }

    const updated = await this.usersService.updateProfile(uid, {
      nickname: dto.nickname,
      avatarUrl: dto.avatar_url
    });

    return {
      uid: updated.uid,
      nickname: updated.nickname,
      avatar_url: updated.avatarUrl
    };
  }

  private buildAuthResult(user: UserEntity) {
    const token = this.jwtService.sign({
      sub: user.uid,
      nickname: user.nickname
    });

    return {
      uid: user.uid,
      nickname: user.nickname,
      avatar_url: user.avatarUrl,
      token
    };
  }
}
