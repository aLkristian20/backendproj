import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { UserAccount } from './entities/user-account.entity';
import { UserRole } from './user-role.enum';

export interface NewCustomerAccount {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface SafeUser {
  userId: number;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  customer?: {
    customerId: number;
    firstName: string;
    lastName: string;
    phone: string | null;
  };
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserAccount)
    private readonly userRepository: Repository<UserAccount>,
    private readonly dataSource: DataSource,
  ) {}

  findByEmail(email: string): Promise<UserAccount | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  findByEmailForAuthentication(email: string): Promise<UserAccount | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.customer', 'customer')
      .where('user.email = :email', { email })
      .getOne();
  }

  findById(userId: number): Promise<UserAccount | null> {
    return this.userRepository.findOne({
      where: { userId },
      relations: { customer: true },
    });
  }

  async createCustomerAccount(input: NewCustomerAccount): Promise<SafeUser> {
    const created = await this.dataSource.transaction(async (manager) => {
      const userRepository = manager.getRepository(UserAccount);
      const customerRepository = manager.getRepository(Customer);

      const account = await userRepository.save(
        userRepository.create({
          email: input.email,
          passwordHash: input.passwordHash,
          role: UserRole.CUSTOMER,
          isActive: true,
        }),
      );

      const customer = await customerRepository.save(
        customerRepository.create({
          user: account,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone ?? null,
        }),
      );

      return { account, customer };
    });

    return this.toSafeUser(created.account, created.customer);
  }

  toSafeUser(account: UserAccount, customer = account.customer): SafeUser {
    const safeUser: SafeUser = {
      userId: account.userId,
      email: account.email,
      role: account.role,
      isActive: account.isActive,
      createdAt: account.createdAt,
    };

    if (customer) {
      safeUser.customer = {
        customerId: customer.customerId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
      };
    }

    return safeUser;
  }
}
