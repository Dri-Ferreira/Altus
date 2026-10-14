import { IsEmail, IsString, MaxLength } from 'class-validator';
import { CodePointLength } from '../validators/code-point-length';

export class RegisterDto {
  @IsEmail({ ignore_max_length: true })
  @MaxLength(320)
  email!: string;

  @IsString()
  @CodePointLength(15, 128)
  password!: string;
}
