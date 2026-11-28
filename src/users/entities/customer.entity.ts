import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserAccount } from './user-account.entity';

@Entity({ name: 'customer' })
export class Customer {
  @PrimaryGeneratedColumn({ name: 'CustomerID', type: 'int' })
  customerId!: number;

  @OneToOne(() => UserAccount, (user) => user.customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'UserID', referencedColumnName: 'userId' })
  user!: UserAccount;

  @Column({ name: 'FirstName', type: 'varchar', length: 80 })
  firstName!: string;

  @Column({ name: 'LastName', type: 'varchar', length: 80 })
  lastName!: string;

  @Column({ name: 'Phone', type: 'varchar', length: 24, nullable: true })
  phone!: string | null;
}
