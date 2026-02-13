import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 50)
  nickname?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  avatar_url?: string;
}

