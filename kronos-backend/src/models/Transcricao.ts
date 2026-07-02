import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, JoinColumn } from 'typeorm';
import { Audio } from './Audio';

@Entity('transcricao')
export class Transcricao {
  @PrimaryGeneratedColumn({
    name: 'idTranscricao',
    type: 'int'
  })
  idTranscricao: number;

  @Column({
    name: 'idAudio',
    type: 'int',
    unique: true,
    nullable: false
  })
  idAudio: number;

  @Column({
    name: 'textoTranscricao',
    type: 'text',
    nullable: false
  })
  textoTranscricao: string;

  @CreateDateColumn({
    name: 'dataProcessamento',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP'
  })
  dataProcessamento: Date;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true
  })
  sumario: string;

  @Column({
    name: 'textoComInterlocutores',
    type: 'text',
    nullable: true,
    comment: 'Transcrição formatada com identificação de interlocutores'
  })
  textoComInterlocutores: string;

  @Column({
    name: 'numeroInterlocutores',
    type: 'int',
    nullable: true,
    default: 1,
    comment: 'Número de interlocutores identificados na transcrição'
  })
  numeroInterlocutores: number;

  @Column({
    name: 'temDiarizacao',
    type: 'boolean',
    nullable: false,
    default: false,
    comment: 'Indica se a transcrição possui identificação de interlocutores'
  })
  temDiarizacao: boolean;

  @Column({
    name: 'words',
    type: 'jsonb',
    nullable: true,
    comment: 'Array de palavras com timestamps para sincronização de player: [{ start: number, end: number, text: string, speaker?: string }]'
  })
  words: Array<{ start: number; end: number; text: string; speaker?: string }>;

  @OneToOne(() => Audio, audio => audio.transcricao, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'idAudio' })
  audio: Audio;
}