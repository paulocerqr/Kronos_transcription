import { videoRepository } from '../../repository';
import { Video } from '../../models';

export class VideoService {
  
  /**
   * Buscar todos os vídeos
   */
  async getAllVideos(): Promise<Video[]> {
    return await videoRepository.findAll();
  }

  /**
   * Buscar vídeo por ID
   */
  async getVideoById(id: number): Promise<Video | null> {
    return await videoRepository.findById(id);
  }

  /**
   * Buscar vídeo por hash
   */
  async getVideoByHash(hash: string): Promise<Video | null> {
    return await videoRepository.findByHash(hash);
  }

  /**
   * Criar novo vídeo
   */
  async createVideo(videoData: Partial<Video>): Promise<Video> {
    return await videoRepository.create(videoData);
  }

  /**
   * Atualizar vídeo
   */
  async updateVideo(id: number, videoData: Partial<Video>): Promise<Video | null> {
    return await videoRepository.update(id, videoData);
  }

  /**
   * Deletar vídeo
   */
  async deleteVideo(id: number): Promise<boolean> {
    return await videoRepository.delete(id);
  }

  /**
   * Verificar se hash já existe
   */
  async existsByHash(hash: string): Promise<boolean> {
    return await videoRepository.existsByHash(hash);
  }

  /**
   * Buscar vídeos recentes (últimos 10)
   */
  async getRecentVideos(limit: number = 10): Promise<Video[]> {
    const allVideos = await this.getAllVideos();
    return allVideos
      .sort((a, b) => new Date(b.dataUpload).getTime() - new Date(a.dataUpload).getTime())
      .slice(0, limit);
  }

  /**
   * Buscar vídeos com transcrições
   */
  async getVideosWithTranscriptions(): Promise<Video[]> {
    const allVideos = await this.getAllVideos();
    return allVideos.filter(video => 
      video.audio && video.audio.transcricao
    );
  }

  /**
   * Buscar vídeos sem transcrições
   */
  async getVideosWithoutTranscriptions(): Promise<Video[]> {
    const allVideos = await this.getAllVideos();
    return allVideos.filter(video => 
      !video.audio || !video.audio.transcricao
    );
  }

  /**
   * Contar total de vídeos
   */
  async countVideos(): Promise<number> {
    const videos = await this.getAllVideos();
    return videos.length;
  }

  /**
   * Obter estatísticas dos vídeos
   */
  async getVideoStats(): Promise<{
    total: number;
    withTranscriptions: number;
    withoutTranscriptions: number;
    recentCount: number;
  }> {
    const allVideos = await this.getAllVideos();
    const withTranscriptions = allVideos.filter(video => 
      video.audio && video.audio.transcricao
    );
    const withoutTranscriptions = allVideos.filter(video => 
      !video.audio || !video.audio.transcricao
    );
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentVideos = allVideos.filter(video => 
      new Date(video.dataUpload) >= sevenDaysAgo
    );

    return {
      total: allVideos.length,
      withTranscriptions: withTranscriptions.length,
      withoutTranscriptions: withoutTranscriptions.length,
      recentCount: recentVideos.length
    };
  }
}

export const videoService = new VideoService();
