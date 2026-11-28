import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reservation } from '../../reservations/entities/reservation.entity';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { RoomStatus } from '../room-status.enum';

@Entity({ name: 'room' })
export class Room {
  @PrimaryGeneratedColumn({ name: 'RoomID', type: 'int' })
  roomId!: number;

  @Column({ name: 'RoomNumber', type: 'varchar', length: 12, unique: true })
  roomNumber!: string;

  @ManyToOne(() => RoomType, (roomType) => roomType.rooms, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'RoomTypeID', referencedColumnName: 'roomTypeId' })
  roomType!: RoomType;

  @Column({
    name: 'RoomStatus',
    type: 'enum',
    enum: RoomStatus,
    default: RoomStatus.ACTIVE,
  })
  roomStatus!: RoomStatus;

  @Column({ name: 'FloorNumber', type: 'smallint', unsigned: true })
  floorNumber!: number;

  @OneToMany(() => Reservation, (reservation) => reservation.room)
  reservations?: Reservation[];
}
