import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @Length(2, 50)
  nickname!: string;

  @IsString()
  @Length(6, 32)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  avatar_url?: string;
}
