import { Request, Response } from 'express';
import { AudioController } from '../audio/audioContoller';
import { TranscricaoController } from '../transcricao/trancricaoController';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';

export class RecordedAudioController {
  
  private audioController: AudioController;
  private transcricaoController: TranscricaoController;

  constructor() {
    this.audioController = new AudioController();
    this.transcricaoController = new TranscricaoController();
  }

  /**
   * Processa gravação de áudio diretamente (para Assembly AI)
   */
  public async processarGravacaoAudio(req: Request, res: Response): Promise<void> {
    try {
      
      const audioData = req.body;
      
      if (!audioData) {
        res.status(400).json({
          success: false,
          message: 'Dados de áudio não fornecidos'
        });
        return;
      }

      
      res.status(200).json({
        success: true,
        message: 'Processamento de áudio gravado iniciado',
        data: {
          processing: true,
          timestamp: new Date().toISOString()
        }
      });
      
    } catch (error) {
      console.error('Erro ao processar gravação de áudio:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Recebe áudio gravado e salva para processamento
   */
  public async receberAudioGravado(req: any, res: Response): Promise<void> {
    try {
      const audioFile = req.file;
      
      if (!audioFile) {
        res.status(400).json({
          success: false,
          message: 'Arquivo de áudio não fornecido'
        });
        return;
      }

      
      const audioBuffer = fs.readFileSync(audioFile.path);
      const audioHash = crypto.createHash('sha256').update(audioBuffer).digest('hex');
      
      const textoTranscricao = await this.transcricaoController.realizarTranscricao(
        audioFile.path, 
        audioFile.originalname
      );
      
      res.status(200).json({
        success: true,
        message: 'Áudio gravado processado com sucesso',
        data: {
          hash: audioHash,
          filename: audioFile.originalname,
          transcricao: textoTranscricao,
          sumario: this.transcricaoController.gerarSumario(textoTranscricao),
          processedAt: new Date().toISOString()
        }
      });

      fs.unlinkSync(audioFile.path);
      
    } catch (error) {
      console.error('Erro ao receber áudio gravado:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Verifica status de processamento de áudio gravado
   */
  public async verificarStatusGravacao(req: Request, res: Response): Promise<void> {
    try {
      const { hash } = req.params;
      
      if (!hash) {
        res.status(400).json({
          success: false,
          message: 'Hash do áudio é obrigatório'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Status da gravação',
        data: {
          hash,
          status: 'processed',
          timestamp: new Date().toISOString()
        }
      });
      
    } catch (error) {
      console.error('Erro ao verificar status da gravação:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }
}