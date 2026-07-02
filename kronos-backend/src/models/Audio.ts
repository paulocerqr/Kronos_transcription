import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, Index } from 'typeorm';
import { Video } from './Video';
import { Transcricao } from './Transcricao';

@Entity('audio')
@Index('idx_audio_hash', ['hash']) 
export class Audio {
  @PrimaryGeneratedColumn({
    name: 'idAudio',
    type: 'int'
  })
  idAudio: number;

  @Column({
    name: 'idVideo',
    type: 'int',
    unique: true,
    nullable: false
  })
  idVideo: number;

  @Column({
    type: 'interval',
    nullable: true
  })
  tempo: string;

  @Column({
    type: 'varchar',
    length: 10,
    nullable: true
  })
  formato: string;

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

  @OneToOne(() => Video, video => video.audio, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'idVideo' })
  video: Video;

  @OneToOne(() => Transcricao, transcricao => transcricao.audio)
  transcricao: Transcricao;
}