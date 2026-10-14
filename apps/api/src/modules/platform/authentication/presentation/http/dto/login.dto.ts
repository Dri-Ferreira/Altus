import { IsEmail, IsString, MaxLength } from 'class-validator';
import { CodePointLength } from '../validators/code-point-length';

export class LoginDto {
  @IsEmail({ ignore_max_length: true })
  @MaxLength(320)
  email!: string;

  @IsString()
  @CodePointLength(1, 128)
  password!: string;
}
