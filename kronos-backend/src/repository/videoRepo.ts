import { Repository } from 'typeorm';
import { AppDataSource } from '../config/typeorm';
import { Video } from '../models/Video';

export class VideoRepository {
  private repository: Repository<Video>;

  constructor() {
    this.repository = AppDataSource.getRepository(Video);
  }

  async findAll(): Promise<Video[]> {
    return await this.repository.find({
      relations: ['audio', 'audio.transcricao']
    });
  }

  async findById(id: number): Promise<Video | null> {
    return await this.repository.findOne({
      where: { idVideo: id },
      relations: ['audio', 'audio.transcricao']
    });
  }

  async findByHash(hash: string): Promise<Video | null> {
    return await this.repository.findOne({
      where: { hash },
      relations: ['audio', 'audio.transcricao']
    });
  }

  async create(videoData: Partial<Video>): Promise<Video> {
    const video = this.repository.create(videoData);
    return await this.repository.save(video);
  }

  async update(id: number, videoData: Partial<Video>): Promise<Video | null> {
    await this.repository.update(id, videoData);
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
}

export const videoRepository = new VideoRepository();