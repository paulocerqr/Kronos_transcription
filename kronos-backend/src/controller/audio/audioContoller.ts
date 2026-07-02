import { Request, Response } from 'express';
import { audioService } from '../../service/audio/audioService';
import * as crypto from 'crypto';
import * as path from 'path';
import * as fs from 'fs';

export class AudioController {
  
  /**
   * Lista todos os áudios do banco de dados
   */
  public async listAllAudios(req: Request, res: Response): Promise<void> {
    try {
      const audios = await audioService.getAllAudios();

      res.status(200).json({
        success: true,
        message: 'Lista de todos os áudios do banco de dados',
        data: {
          count: audios.length,
          audios: audios.map(audio => ({
            id: audio.idAudio,
            hash: audio.hash,
            formato: audio.formato,
            tempo: audio.tempo,
            videoId: audio.idVideo,
            video: audio.video ? {
              id: audio.video.idVideo,
              hash: audio.video.hash,
              dataUpload: audio.video.dataUpload
            } : null,
            transcricao: audio.transcricao ? {
              id: audio.transcricao.idTranscricao,
              texto: audio.transcricao.textoTranscricao,
              sumario: audio.transcricao.sumario,
              dataProcessamento: audio.transcricao.dataProcessamento
            } : null
          }))
        }
      });
    } catch (error) {
      console.error('Erro ao listar áudios do banco de dados:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao listar áudios do banco de dados',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Lista todos os áudios
   */
  public async listarAudios(req: Request, res: Response): Promise<void> {
    try {
      const exemplosPath = path.join(__dirname, '../../exemplos');
      const files = fs.readdirSync(exemplosPath);
      
      const audioFiles = files.filter(file => 
        file.endsWith('.mp3') || file.endsWith('.wav') || file.endsWith('.m4a')
      );

      const audioList = audioFiles.map(file => {
        const filePath = path.join(exemplosPath, file);
        const stats = fs.statSync(filePath);
        
        return {
          filename: file,
          path: filePath,
          size: stats.size,
          created: stats.birthtime,
          modified: stats.mtime
        };
      });

      res.status(200).json({
        success: true,
        message: 'Lista de arquivos de áudio',
        data: {
          count: audioList.length,
          files: audioList
        }
      });
    } catch (error) {
      console.error('Erro ao listar arquivos de áudio:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao listar arquivos de áudio',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Buscar áudio por ID
   */
  public async buscarAudioPorId(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID do áudio é obrigatório'
        });
        return;
      }

      const audio = await audioService.getAudioById(parseInt(id));
      
      if (!audio) {
        res.status(404).json({
          success: false,
          message: 'Áudio não encontrado'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Áudio encontrado',
        data: {
          id: audio.idAudio,
          hash: audio.hash,
          formato: audio.formato,
          tempo: audio.tempo,
          videoId: audio.idVideo,
          transcricao: audio.transcricao ? {
            id: audio.transcricao.idTranscricao,
            texto: audio.transcricao.textoTranscricao,
            sumario: audio.transcricao.sumario,
            dataProcessamento: audio.transcricao.dataProcessamento
          } : null
        }
      });
    } catch (error) {
      console.error('Erro ao buscar áudio:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Extrai áudio do vídeo usando ffmpeg
   */
  public async extrairAudio(videoPath: string, videoHash: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const ffmpeg = require('fluent-ffmpeg');
      const audioOutputPath = path.join(path.dirname(videoPath), `audio_${videoHash}.mp3`);

      ffmpeg(videoPath)
        .output(audioOutputPath)
        .audioCodec('libmp3lame')
        .audioFrequency(44100)
        .audioBitrate('128k')
        .format('mp3')
        .noVideo()
        .on('end', () => {
          resolve(audioOutputPath);
        })
        .on('error', (err: Error) => {
          console.error('Erro ao extrair áudio:', err);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Verifica se o arquivo é de áudio baseado na extensão
   */
  public isAudioFile(filename: string): boolean {
    const audioExtensions = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.wma'];
    const ext = path.extname(filename).toLowerCase();
    const isAudio = audioExtensions.includes(ext);
    
    return isAudio;
  }

  /**
   * Criar registro de áudio no banco de dados
   */
  public async criarAudio(audioData: {
    idVideo: number;
    hash: string;
    formato: string;
    tempo?: string;
    filename?: string;
  }): Promise<any> {
    try {
      console.log('🎵 Tentando criar áudio:', audioData);
      console.log('🎵 Hash do áudio:', audioData.hash);
      console.log('🎵 VideoID:', audioData.idVideo);
      
      // Verificar se já existe um áudio com o mesmo hash
      const existingAudio = await audioService.getAudioByHash(audioData.hash);
      
      if (existingAudio) {
        console.log('✅ Áudio já existe - retornando registro existente');
        console.log('✅ Audio ID existente:', existingAudio.idAudio);
        console.log('✅ Video ID do áudio existente:', existingAudio.idVideo);
        return existingAudio;
      }
      
      console.log('🆕 Criando novo registro de áudio...');
      const newAudio = await audioService.createAudio(audioData);
      console.log('✅ Áudio criado com ID:', newAudio.idAudio);
      
      return newAudio;
    } catch (error) {
      console.error('❌ Erro ao criar registro de áudio:', error);
      
      // Se é erro de constraint unique, tentar buscar o áudio existente
      if (error instanceof Error && error.message.includes('duplicate key value violates unique constraint')) {
        console.log('🔄 Erro de constraint unique no áudio - buscando registro existente');
        
        try {
          const existingAudio = await audioService.getAudioByHash(audioData.hash);
          if (existingAudio) {
            console.log('✅ Áudio encontrado após erro de constraint - retornando existente');
            return existingAudio;
          }
        } catch (searchError) {
          console.error('❌ Erro ao buscar áudio após constraint unique:', searchError);
        }
      }
      
      throw error;
    }
  }

  /**
   * Deletar áudio por ID
   */
  public async deletarAudio(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID do áudio é obrigatório'
        });
        return;
      }

      await audioService.deleteAudio(parseInt(id));

      res.status(200).json({
        success: true,
        message: 'Áudio deletado com sucesso'
      });
    } catch (error) {
      console.error('Erro ao deletar áudio:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }
}