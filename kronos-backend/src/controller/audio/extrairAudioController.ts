import { Request, Response } from 'express';
import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

export class ExtrairAudioController {
  
  /**
   * Extrai áudio de um arquivo de vídeo MP4
   * @param req - Request object
   * @param res - Response object
   */
  public async extrairAudio(req: Request, res: Response): Promise<void> {
    try {
      const videoPath = path.join(__dirname, '../../exemplos/Uma das melhores frases do cinema - tgcouto (360p, h264, youtube).mp4');
      
      if (!fs.existsSync(videoPath)) {
        res.status(404).json({
          success: false,
          message: 'Arquivo de vídeo não encontrado'
        });
        return;
      }

      const hash = crypto.randomBytes(32).toString('hex');
      
      const audioOutputPath = path.join(__dirname, '../../exemplos', `audio_${hash}.mp3`);

      ffmpeg(videoPath)
        .output(audioOutputPath)
        .audioCodec('libmp3lame')
        .audioFrequency(44100)
        .audioBitrate('128k')
        .format('mp3')
        .noVideo()
        .on('start', (commandLine: string) => {
        })
        .on('progress', (progress: any) => {
        })
        .on('end', () => {
          
          const audioStats = fs.statSync(audioOutputPath);
          
          res.status(200).json({
            success: true,
            message: 'Áudio extraído com sucesso',
            data: {
              audioPath: audioOutputPath,
              audioHash: hash,
              audioSize: audioStats.size,
              audioFormat: 'mp3',
              originalVideoPath: videoPath
            }
          });
        })
        .on('error', (err: any) => {
          console.error('Erro ao extrair áudio:', err.message);
          
          if (fs.existsSync(audioOutputPath)) {
            fs.unlinkSync(audioOutputPath);
          }
          
          res.status(500).json({
            success: false,
            message: 'Erro ao extrair áudio do vídeo',
            error: err.message
          });
        })
        .run();

    } catch (error) {
      console.error('Erro geral na extração de áudio:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Extrai áudio de um vídeo enviado via upload
   * @param req - Request object (deve conter o arquivo de vídeo)
   * @param res - Response object
   */
  public async extrairAudioUpload(req: any, res: Response): Promise<void> {
    try {
      const videoFile = req.file;
      
      if (!videoFile) {
        res.status(400).json({
          success: false,
          message: 'Nenhum arquivo de vídeo foi enviado'
        });
        return;
      }

      
      const hash = crypto.randomBytes(32).toString('hex');
      
      const audioOutputPath = path.join(path.dirname(videoFile.path), `audio_${hash}.mp3`);

      ffmpeg(videoFile.path)
        .output(audioOutputPath)
        .audioCodec('libmp3lame')
        .audioFrequency(44100)
        .audioBitrate('128k')
        .format('mp3')
        .noVideo()
        .on('start', (commandLine: string) => {
        })
        .on('progress', (progress: any) => {
        })
        .on('end', () => {
          
          const audioStats = fs.statSync(audioOutputPath);
          
          res.status(200).json({
            success: true,
            message: 'Áudio extraído com sucesso do arquivo enviado',
            data: {
              audioPath: audioOutputPath,
              audioHash: hash,
              audioSize: audioStats.size,
              audioFormat: 'mp3',
              originalVideoName: videoFile.originalname,
              originalVideoSize: videoFile.size
            }
          });

          if (fs.existsSync(videoFile.path)) {
            fs.unlinkSync(videoFile.path);
          }
        })
        .on('error', (err: any) => {
          console.error('❌ Erro ao extrair áudio do upload:', err.message);
          
          if (fs.existsSync(audioOutputPath)) {
            fs.unlinkSync(audioOutputPath);
          }
          if (fs.existsSync(videoFile.path)) {
            fs.unlinkSync(videoFile.path);
          }
          
          res.status(500).json({
            success: false,
            message: 'Erro ao extrair áudio do vídeo enviado',
            error: err.message
          });
        })
        .run();

    } catch (error) {
      console.error('Erro geral na extração de áudio via upload:', error);
      
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }


}