import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/user-role.enum';
import { AccessTokenPayload, AuthenticatedUser } from './authenticated-user.interface';

type RequestWithUser = Request & { user: AuthenticatedUser };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('A valid Bearer token is required.');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    if (!Number.isSafeInteger(payload.sub) || !Object.values(UserRole).includes(payload.role)) {
      throw new UnauthorizedException('Invalid access token.');
    }

    const account = await this.usersService.findById(payload.sub);
    if (!account || !account.isActive || account.role !== payload.role) {
      throw new UnauthorizedException('Invalid access token.');
    }

    request.user = {
      userId: account.userId,
      email: account.email,
      role: account.role,
      customerId: account.customer?.customerId,
    };
    return true;
  }
}
