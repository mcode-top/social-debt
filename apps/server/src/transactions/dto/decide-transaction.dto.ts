import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DecideTransactionDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string;
}

