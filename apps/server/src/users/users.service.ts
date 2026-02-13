import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../entities/user.entity';
import { generateUniqueUid } from '../utils/uid';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>
  ) {}

  async generateUid(): Promise<string> {
    return generateUniqueUid(async (uid) => {
      const user = await this.usersRepository.findOne({ where: { uid } });
      return Boolean(user);
    });
  }

  async create(params: {
    nickname: string;
    passwordHash: string;
    avatarUrl?: string | null;
  }): Promise<UserEntity> {
    const uid = await this.generateUid();
    const user = this.usersRepository.create({
      uid,
      nickname: params.nickname,
      passwordHash: params.passwordHash,
      avatarUrl: params.avatarUrl ?? null
    });

    return this.usersRepository.save(user);
  }

  async findByUid(uid: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { uid } });
  }

  async findByNickname(nickname: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { nickname } });
  }

  async updateProfile(uid: string, payload: Partial<Pick<UserEntity, 'nickname' | 'avatarUrl'>>): Promise<UserEntity> {
    const user = await this.findByUid(uid);

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (payload.nickname !== undefined) {
      const nickname = payload.nickname.trim();
      const existed = await this.findByNickname(nickname);

      if (existed && existed.uid !== uid) {
        throw new ConflictException('昵称已被使用，请更换昵称');
      }

      user.nickname = nickname;
    }

    if (payload.avatarUrl !== undefined) {
      user.avatarUrl = payload.avatarUrl;
    }

    return this.usersRepository.save(user);
  }
}
