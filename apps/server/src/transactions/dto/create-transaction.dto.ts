import { IsInt, IsString, Length, Min } from 'class-validator';

export class CreateTransactionDto {
  @IsString()
  @Length(6, 16)
  to_uid!: string;

  @IsInt()
  @Min(1)
  amount!: number;

  @IsString()
  @Length(1, 255)
  reason!: string;
}

