import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity';
import { UserAccount } from './entities/user-account.entity';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserAccount, Customer])],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
