import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Room } from '../../rooms/entities/room.entity';

const decimalNumberTransformer = {
  to(value: number): number {
    return value;
  },
  from(value: string): number {
    return Number(value);
  },
};

@Entity({ name: 'roomtype' })
export class RoomType {
  @PrimaryGeneratedColumn({ name: 'RoomTypeID', type: 'int' })
  roomTypeId!: number;

  @Column({ name: 'TypeName', type: 'varchar', length: 60, unique: true })
  typeName!: string;

  @Column({ name: 'Description', type: 'varchar', length: 255, nullable: true })
  description!: string | null;

  @Column({
    name: 'PricePerNight',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalNumberTransformer,
  })
  pricePerNight!: number;

  @Column({ name: 'Capacity', type: 'smallint', unsigned: true })
  capacity!: number;

  @OneToMany(() => Room, (room) => room.roomType)
  rooms?: Room[];
}
