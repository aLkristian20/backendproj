import {
  Column,
  CreateDateColumn,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Customer } from './customer.entity';
import { UserRole } from '../user-role.enum';

@Entity({ name: 'useraccount' })
export class UserAccount {
  @PrimaryGeneratedColumn({ name: 'UserID', type: 'int' })
  userId!: number;

  @Column({ name: 'Email', type: 'varchar', length: 254, unique: true })
  email!: string;

  @Column({ name: 'PasswordHash', type: 'varchar', length: 255, select: false })
  passwordHash!: string;

  @Column({
    name: 'Role',
    type: 'enum',
    enum: UserRole,
    default: UserRole.CUSTOMER,
  })
  role!: UserRole;

  @Column({ name: 'IsActive', type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'UpdatedAt', type: 'datetime' })
  updatedAt!: Date;

  @OneToOne(() => Customer, (customer) => customer.user)
  customer?: Customer;
}
