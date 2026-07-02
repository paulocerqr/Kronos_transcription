import { Repository } from 'typeorm';
import { AppDataSource } from '../config/typeorm';
import { Transcricao } from '../models/Transcricao';

export class TranscricaoRepository {
  private repository: Repository<Transcricao>;

  constructor() {
    this.repository = AppDataSource.getRepository(Transcricao);
  }

  async findAll(): Promise<Transcricao[]> {
    return await this.repository.find({
      relations: ['audio', 'audio.video']
    });
  }

  async findAllWithRelations(): Promise<Transcricao[]> {
    return await this.repository.find({
      relations: ['audio', 'audio.video'],
      order: {
        dataProcessamento: 'DESC'
      }
    });
  }

  async findById(id: number): Promise<Transcricao | null> {
    return await this.repository.findOne({
      where: { idTranscricao: id },
      relations: ['audio', 'audio.video']
    });
  }

  async findByAudioId(audioId: number): Promise<Transcricao | null> {
    return await this.repository.findOne({
      where: { idAudio: audioId },
      relations: ['audio', 'audio.video']
    });
  }

  async findByText(searchText: string): Promise<Transcricao[]> {
    return await this.repository.find({
      where: {
        textoTranscricao: `%${searchText}%` as any // Usando LIKE
      },
      relations: ['audio', 'audio.video']
    });
  }

  async findBySummary(searchText: string): Promise<Transcricao[]> {
    return await this.repository.find({
      where: {
        sumario: `%${searchText}%` as any // Usando LIKE
      },
      relations: ['audio', 'audio.video']
    });
  }

  async create(transcricaoData: Partial<Transcricao>): Promise<Transcricao> {
    const transcricao = this.repository.create(transcricaoData);
    return await this.repository.save(transcricao);
  }

  async update(id: number, transcricaoData: Partial<Transcricao>): Promise<Transcricao | null> {
    await this.repository.update(id, transcricaoData);
    return await this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async existsByAudioId(audioId: number): Promise<boolean> {
    const count = await this.repository.count({ where: { idAudio: audioId } });
    return count > 0;
  }

  async findByDateRange(startDate: Date, endDate: Date): Promise<Transcricao[]> {
    return await this.repository
      .createQueryBuilder('transcricao')
      .where('transcricao.dataProcessamento BETWEEN :start AND :end', {
        start: startDate,
        end: endDate
      })
      .leftJoinAndSelect('transcricao.audio', 'audio')
      .leftJoinAndSelect('audio.video', 'video')
      .getMany();
  }
}

export const transcricaoRepository = new TranscricaoRepository();