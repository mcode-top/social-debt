import { IsOptional, IsString, Length } from 'class-validator';

export class AddFriendDto {
  @IsString()
  @Length(6, 16)
  friend_uid!: string;

  @IsOptional()
  @IsString()
  @Length(1, 50)
  friend_nickname?: string;
}

