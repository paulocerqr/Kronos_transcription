import { Repository } from 'typeorm';
import { AppDataSource } from '../config/typeorm';
import { Audio } from '../models/Audio';

export class AudioRepository {
  private repository: Repository<Audio>;

  constructor() {
    this.repository = AppDataSource.getRepository(Audio);
  }

  async findAll(): Promise<Audio[]> {
    return await this.repository.find({
      relations: ['video', 'transcricao']
    });
  }

  async findById(id: number): Promise<Audio | null> {
    return await this.repository.findOne({
      where: { idAudio: id },
      relations: ['video', 'transcricao']
    });
  }

  async findByVideoId(videoId: number): Promise<Audio | null> {
    return await this.repository.findOne({
      where: { idVideo: videoId },
      relations: ['video', 'transcricao']
    });
  }

  async findByHash(hash: string): Promise<Audio | null> {
    return await this.repository.findOne({
      where: { hash },
      relations: ['video', 'transcricao']
    });
  }

  async create(audioData: Partial<Audio>): Promise<Audio> {
    const audio = this.repository.create(audioData);
    return await this.repository.save(audio);
  }

  async update(id: number, audioData: Partial<Audio>): Promise<Audio | null> {
    await this.repository.update(id, audioData);
    return await this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async existsByHash(hash: string): Promise<boolean> {
    const count = await this.repository.count({ where: { hash } });
    return count > 0;
  }

  async existsByVideoId(videoId: number): Promise<boolean> {
    const count = await this.repository.count({ where: { idVideo: videoId } });
    return count > 0;
  }
}

export const audioRepository = new AudioRepository();