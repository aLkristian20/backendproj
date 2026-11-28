import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { RegisterDto } from './dto/register.dto';
import { AccessTokenPayload } from './authenticated-user.interface';
import { UsersService } from '../users/users.service';
import { UserAccount } from '../users/entities/user-account.entity';

const BCRYPT_ROUNDS = 12;

function isDuplicateEmailError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }

  return error.code === 'ER_DUP_ENTRY';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterDto) {
    if (Buffer.byteLength(input.password, 'utf8') > 72) {
      throw new BadRequestException('Password must not exceed 72 UTF-8 bytes.');
    }

    const existing = await this.usersService.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    try {
      return await this.usersService.createCustomerAccount({
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
      });
    } catch (error) {
      if (isDuplicateEmailError(error)) {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const account = await this.usersService.findByEmailForAuthentication(email);

    if (
      !account ||
      !account.isActive ||
      !(await bcrypt.compare(password, account.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const payload: AccessTokenPayload = {
      sub: account.userId,
      role: account.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: this.usersService.toSafeUser(account),
    };
  }

  getCurrentUser(account: UserAccount) {
    return this.usersService.toSafeUser(account);
  }
}
