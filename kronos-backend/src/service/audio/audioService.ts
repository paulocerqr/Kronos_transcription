import { audioRepository } from '../../repository';
import { Audio } from '../../models';

export class AudioService {
  
  /**
   * Buscar todos os áudios
   */
  async getAllAudios(): Promise<Audio[]> {
    return await audioRepository.findAll();
  }

  /**
   * Buscar áudio por ID
   */
  async getAudioById(id: number): Promise<Audio | null> {
    return await audioRepository.findById(id);
  }

  /**
   * Buscar áudio por ID do vídeo
   */
  async getAudioByVideoId(videoId: number): Promise<Audio | null> {
    return await audioRepository.findByVideoId(videoId);
  }

  /**
   * Buscar áudio por hash
   */
  async getAudioByHash(hash: string): Promise<Audio | null> {
    return await audioRepository.findByHash(hash);
  }

  /**
   * Criar novo áudio
   */
  async createAudio(audioData: Partial<Audio>): Promise<Audio> {
    return await audioRepository.create(audioData);
  }

  /**
   * Atualizar áudio
   */
  async updateAudio(id: number, audioData: Partial<Audio>): Promise<Audio | null> {
    return await audioRepository.update(id, audioData);
  }

  /**
   * Deletar áudio
   */
  async deleteAudio(id: number): Promise<boolean> {
    return await audioRepository.delete(id);
  }

  /**
   * Verificar se já existe áudio para um vídeo
   */
  async existsByVideoId(videoId: number): Promise<boolean> {
    const audio = await this.getAudioByVideoId(videoId);
    return !!audio;
  }

  /**
   * Buscar áudios por formato
   */
  async getAudiosByFormat(formato: string): Promise<Audio[]> {
    const allAudios = await this.getAllAudios();
    return allAudios.filter(audio => 
      audio.formato?.toLowerCase() === formato.toLowerCase()
    );
  }

  /**
   * Buscar áudios com transcrições
   */
  async getAudiosWithTranscriptions(): Promise<Audio[]> {
    const allAudios = await this.getAllAudios();
    return allAudios.filter(audio => audio.transcricao);
  }

  /**
   * Buscar áudios sem transcrições
   */
  async getAudiosWithoutTranscriptions(): Promise<Audio[]> {
    const allAudios = await this.getAllAudios();
    return allAudios.filter(audio => !audio.transcricao);
  }

  /**
   * Contar total de áudios
   */
  async countAudios(): Promise<number> {
    const audios = await this.getAllAudios();
    return audios.length;
  }

  /**
   * Obter estatísticas dos áudios
   */
  async getAudioStats(): Promise<{
    total: number;
    withTranscriptions: number;
    withoutTranscriptions: number;
    formats: { [key: string]: number };
  }> {
    const allAudios = await this.getAllAudios();
    const withTranscriptions = allAudios.filter(audio => audio.transcricao);
    const withoutTranscriptions = allAudios.filter(audio => !audio.transcricao);
    
    const formats: { [key: string]: number } = {};
    allAudios.forEach(audio => {
      const formato = audio.formato || 'unknown';
      formats[formato] = (formats[formato] || 0) + 1;
    });

    return {
      total: allAudios.length,
      withTranscriptions: withTranscriptions.length,
      withoutTranscriptions: withoutTranscriptions.length,
      formats
    };
  }

  /**
   * Calcular duração total dos áudios (se disponível)
   */
  async getTotalDuration(): Promise<string | null> {
    const allAudios = await this.getAllAudios();
    const audiosWithDuration = allAudios.filter(audio => audio.tempo);
    
    if (audiosWithDuration.length === 0) {
      return null;
    }

    return `${audiosWithDuration.length} áudios com informação de duração disponível`;
  }

  /**
   * Buscar áudios recentes
   */
  async getRecentAudios(limit: number = 10): Promise<Audio[]> {
    const allAudios = await this.getAllAudios();
    return allAudios
      .filter(audio => audio.video) // Garantir que tem vídeo associado
      .sort((a, b) => {
        const dateA = a.video?.dataUpload || new Date(0);
        const dateB = b.video?.dataUpload || new Date(0);
        return new Date(dateB).getTime() - new Date(dateA).getTime();
      })
      .slice(0, limit);
  }
}

export const audioService = new AudioService();
