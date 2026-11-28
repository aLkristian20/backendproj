import { UserRole } from '../users/user-role.enum';

export interface AuthenticatedUser {
  userId: number;
  email: string;
  role: UserRole;
  customerId?: number;
}

export interface AccessTokenPayload {
  sub: number;
  role: UserRole;
}
