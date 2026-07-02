import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, Index } from 'typeorm';
import { Audio } from './Audio';

@Entity('video')
@Index('idx_video_hash', ['hash'])
export class Video {
  @PrimaryGeneratedColumn({
    name: 'idVideo',
    type: 'int'
  })
  idVideo: number;

  @Column({
    type: 'char',
    length: 64,
    unique: true,
    nullable: false
  })
  hash: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true
  })
  filename: string;

  @CreateDateColumn({
    name: 'dataUpload',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP'
  })
  dataUpload: Date;

  @OneToOne(() => Audio, audio => audio.video)
  audio: Audio;
}