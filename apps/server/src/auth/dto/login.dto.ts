import { IsString, Length } from 'class-validator';

export class LoginDto {
  @IsString()
  @Length(2, 50)
  identifier!: string;

  @IsString()
  @Length(6, 32)
  password!: string;
}
