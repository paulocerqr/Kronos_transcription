import { Request, Response } from 'express';
import { videoService } from '../../service/video/videoService';
import { audioService } from '../../service/audio/audioService';
import { transcricaoService } from '../../service/transcricao/transcricaoService';
import { audioPreprocessingService } from '../../service/audio/audioPreprocessingService';
import { transcriptionCache } from '../../service/cache/transcriptionCache';
import { addTranscriptionJob } from '../../queue/transcriptionQueue';
import { AudioController } from '../audio/audioContoller';
import { TranscricaoController } from '../transcricao/trancricaoController';
import * as crypto from 'crypto';
import * as path from 'path';
import * as fs from 'fs';



export class VideoController {
  
  private audioController: AudioController;
  private transcricaoController: TranscricaoController;

  constructor() {
    this.audioController = new AudioController();
    this.transcricaoController = new TranscricaoController();
  }

  /**
   * Lista todos os vídeos com suas transcrições
   */
  public async listarVideos(req: Request, res: Response): Promise<void> {
    try {
      const videos = await videoService.getAllVideos();
      
      res.status(200).json({
        success: true,
        message: 'Lista de vídeos carregada com sucesso',
        data: {
          count: videos.length,
          videos: videos.map(video => ({
            id: video.idVideo,
            hash: video.hash,
            dataUpload: video.dataUpload,
            audio: video.audio ? {
              id: video.audio.idAudio,
              formato: video.audio.formato,
              tempo: video.audio.tempo,
              transcricao: video.audio.transcricao ? {
                id: video.audio.transcricao.idTranscricao,
                texto: video.audio.transcricao.textoTranscricao,
                textoComInterlocutores: video.audio.transcricao.textoComInterlocutores,
                numeroInterlocutores: video.audio.transcricao.numeroInterlocutores,
                temDiarizacao: video.audio.transcricao.temDiarizacao,
                sumario: video.audio.transcricao.sumario,
                dataProcessamento: video.audio.transcricao.dataProcessamento
              } : null
            } : null
          }))
        }
      });
    } catch (error) {
      console.error('Erro ao listar vídeos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Busca vídeo por hash
   */
  public async buscarPorHash(req: Request, res: Response): Promise<void> {
    try {
      const { hash } = req.params;
      
      if (!hash || hash.length !== 64) {
        res.status(400).json({
          success: false,
          message: 'Hash inválido. Deve ter 64 caracteres.'
        });
        return;
      }

      const video = await videoService.getVideoByHash(hash);
      
      if (!video) {
        res.status(404).json({
          success: false,
          message: 'Vídeo não encontrado para o hash fornecido',
          data: { hash, exists: false }
        });
        return;
      }

      const hasTranscription = !!(video.audio?.transcricao);

      res.status(200).json({
        success: true,
        message: hasTranscription 
          ? 'Vídeo encontrado com transcrição completa' 
          : 'Vídeo encontrado, mas transcrição ainda em processamento',
        data: {
          id: video.idVideo,
          hash: video.hash,
          dataUpload: video.dataUpload,
          exists: true,
          hasTranscription,
          audio: video.audio ? {
            id: video.audio.idAudio,
            formato: video.audio.formato,
            tempo: video.audio.tempo,
            transcricao: video.audio.transcricao ? {
              id: video.audio.transcricao.idTranscricao,
              texto: video.audio.transcricao.textoTranscricao,
              textoComInterlocutores: video.audio.transcricao.textoComInterlocutores,
              numeroInterlocutores: video.audio.transcricao.numeroInterlocutores,
              temDiarizacao: video.audio.transcricao.temDiarizacao,
              sumario: video.audio.transcricao.sumario,
              dataProcessamento: video.audio.transcricao.dataProcessamento
            } : null
          } : null
        }
      });
    } catch (error) {
      console.error('Erro ao buscar vídeo por hash:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Verifica se um hash já existe no banco antes de iniciar transcrição
   * Endpoint dedicado para verificação prévia de duplicatas
   */
  public async verificarHashDuplicado(req: Request, res: Response): Promise<void> {
    try {
      const { hash } = req.params;
      
      console.log('🔍 Verificando hash duplicado:', hash);
      
      if (!hash) {
        res.status(400).json({
          success: false,
          message: 'Hash não fornecido.',
          data: { isValid: false }
        });
        return;
      }

      // Para hashes alternativos (com timestamp), aceitar formato diferente
      if (!hash.match(/^[a-fA-F0-9]{64}$/) && !hash.includes('_') && !hash.startsWith('fallback_')) {
        res.status(400).json({
          success: false,
          message: 'Formato de hash inválido.',
          data: { isValid: false }
        });
        return;
      }

      const existingVideo = await videoService.getVideoByHash(hash);
      console.log('🔍 Video existente encontrado:', !!existingVideo);
      
      const isDuplicate = !!existingVideo;
      const hasTranscription = !!(existingVideo?.audio?.transcricao);
      
      console.log('🔍 É duplicata:', isDuplicate);
      console.log('🔍 Tem transcrição:', hasTranscription);

      if (isDuplicate) {
        console.log('✅ Hash já existe no banco - arquivo duplicado');
      } else {
        console.log('✅ Hash novo - pode prosseguir');
      }

      res.status(200).json({
        success: true,
        message: isDuplicate 
          ? (hasTranscription 
              ? 'Arquivo já foi processado! Transcrição disponível.' 
              : 'Arquivo já está sendo processado.')
          : 'Arquivo novo - pode prosseguir com o upload.',
        data: {
          hash,
          isDuplicate,
          hasTranscription,
          canProceed: !isDuplicate,
          video: isDuplicate ? {
            id: existingVideo!.idVideo,
            dataUpload: existingVideo!.dataUpload,
            transcricao: hasTranscription ? {
              id: existingVideo!.audio!.transcricao!.idTranscricao,
              texto: existingVideo!.audio!.transcricao!.textoTranscricao,
              textoComInterlocutores: existingVideo!.audio!.transcricao!.textoComInterlocutores,
              numeroInterlocutores: existingVideo!.audio!.transcricao!.numeroInterlocutores,
              temDiarizacao: existingVideo!.audio!.transcricao!.temDiarizacao,
              sumario: existingVideo!.audio!.transcricao!.sumario,
              dataProcessamento: existingVideo!.audio!.transcricao!.dataProcessamento
            } : null
          } : null
        }
      });

    } catch (error) {
      console.error('Erro ao verificar hash duplicado:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Faz upload de vídeo e inicia o processamento
   */
  public async uploadVideo(req: any, res: Response): Promise<void> {
    try {
      const file = req.file;
      const { hash, filename } = req.body;

      console.log('📤 Upload recebido:');
      console.log('📤 Arquivo:', file.originalname);
      console.log('📤 Hash:', hash);
      console.log('📤 Filename:', filename);

      if (!file) {
        res.status(400).json({
          success: false,
          message: 'Nenhum arquivo de vídeo foi enviado'
        });
        return;
      }

      if (!hash || !filename) {
        res.status(400).json({
          success: false,
          message: 'Hash e nome do arquivo são obrigatórios'
        });
        return;
      }

      const existingVideo = await videoService.getVideoByHash(hash);
      
      console.log('🔍 Verificando duplicata no upload...');
      console.log('🔍 Hash do arquivo:', hash);
      console.log('🔍 Video existente:', !!existingVideo);
      
      if (existingVideo) {
        console.log('✅ Arquivo duplicado encontrado - retornando dados existentes');
        fs.unlinkSync(file.path);
        
        const hasTranscription = !!(existingVideo.audio?.transcricao);
        
        
        res.status(200).json({
          success: true,
          message: hasTranscription 
            ? '🎯 Arquivo já foi processado anteriormente! Exibindo transcrição existente abaixo.' 
            : '⏳ Este arquivo já está sendo processado. Aguarde a conclusão da transcrição.',
          data: {
            isExisting: true,
            isDuplicate: true,
            hasTranscription,
            video: {
              id: existingVideo.idVideo,
              hash: existingVideo.hash,
              dataUpload: existingVideo.dataUpload,
              originalFilename: filename, // Para referência no frontend
              audio: existingVideo.audio ? {
                id: existingVideo.audio.idAudio,
                formato: existingVideo.audio.formato,
                tempo: existingVideo.audio.tempo,
                transcricao: existingVideo.audio.transcricao ? {
                  id: existingVideo.audio.transcricao.idTranscricao,
                  texto: existingVideo.audio.transcricao.textoTranscricao,
                  textoComInterlocutores: existingVideo.audio.transcricao.textoComInterlocutores,
                  numeroInterlocutores: existingVideo.audio.transcricao.numeroInterlocutores,
                  temDiarizacao: existingVideo.audio.transcricao.temDiarizacao,
                  sumario: existingVideo.audio.transcricao.sumario,
                  dataProcessamento: existingVideo.audio.transcricao.dataProcessamento
                } : null
              } : null
            }
          }
        });
        return;
      }

      console.log('🆕 Arquivo novo - criando registro no banco');
      console.log('🆕 Hash a ser salvo:', hash);

      const newVideo = await videoService.createVideo({ 
        hash,
        filename: filename // Salvar o nome original do arquivo
      });
      
      console.log('✅ Video criado com ID:', newVideo.idVideo);
      
      await addTranscriptionJob({
        videoId: newVideo.idVideo,
        filePath: file.path,
        originalFilename: filename,
        fileHash: hash,
        priority: 1 // Prioridade normal
      });
      

      res.status(202).json({
        success: true,
        message: 'Upload realizado com sucesso. Processamento iniciado em fila de workers.',
        data: {
          isExisting: false,
          video: {
            id: newVideo.idVideo,
            hash: newVideo.hash,
            dataUpload: newVideo.dataUpload,
            processing: true,
            queuedForProcessing: true
          }
        }
      });

    } catch (error) {
      console.error('❌ Erro no upload de vídeo:', error);
      
      // Verificar se é erro de constraint unique (duplicata)
      if (error instanceof Error && error.message.includes('duplicate key value violates unique constraint')) {
        console.log('🔄 Erro de constraint unique - tentando buscar arquivo existente');
        
        const { hash, filename } = req.body;
        
        try {
          // Buscar o arquivo existente pelo hash
          const existingVideo = await videoService.getVideoByHash(hash);
          
          if (existingVideo) {
            console.log('✅ Arquivo encontrado após erro de constraint - retornando dados existentes');
            
            // Limpar arquivo temporário
            if (req.file && fs.existsSync(req.file.path)) {
              fs.unlinkSync(req.file.path);
            }
            
            const hasTranscription = !!(existingVideo.audio?.transcricao);
            
            res.status(200).json({
              success: true,
              message: hasTranscription 
                ? '🎯 Arquivo já foi processado anteriormente! Exibindo transcrição existente.' 
                : '⏳ Este arquivo já está sendo processado. Aguarde a conclusão.',
              data: {
                isExisting: true,
                isDuplicate: true,
                hasTranscription,
                video: {
                  id: existingVideo.idVideo,
                  hash: existingVideo.hash,
                  dataUpload: existingVideo.dataUpload,
                  originalFilename: filename || 'unknown',
                  audio: existingVideo.audio ? {
                    id: existingVideo.audio.idAudio,
                    formato: existingVideo.audio.formato,
                    tempo: existingVideo.audio.tempo,
                    transcricao: existingVideo.audio.transcricao ? {
                      id: existingVideo.audio.transcricao.idTranscricao,
                      texto: existingVideo.audio.transcricao.textoTranscricao,
                      textoComInterlocutores: existingVideo.audio.transcricao.textoComInterlocutores,
                      numeroInterlocutores: existingVideo.audio.transcricao.numeroInterlocutores,
                      temDiarizacao: existingVideo.audio.transcricao.temDiarizacao,
                      sumario: existingVideo.audio.transcricao.sumario,
                      dataProcessamento: existingVideo.audio.transcricao.dataProcessamento
                    } : null
                  } : null
                }
              }
            });
            return;
          }
        } catch (searchError) {
          console.error('❌ Erro ao buscar arquivo após constraint unique:', searchError);
        }
      }
      
      // Limpar arquivo temporário em caso de erro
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

  /**
   * Processa vídeo ou áudio de forma assíncrona
   */
  private async processarVideoAsync(videoId: number, filePath: string, originalFilename: string, fileHash: string): Promise<void> {
    try {
      
      
      const cachedTranscription = await transcriptionCache.get(fileHash);
      
      if (cachedTranscription) {
        
        const isAudioFile = this.audioController.isAudioFile(originalFilename);
        let audioPath: string;
        
        if (isAudioFile) {
          audioPath = filePath;
        } else {
          audioPath = await this.audioController.extrairAudio(filePath, fileHash);
        }
        
        // Capturar duração do áudio
        const duration = await audioPreprocessingService.getAudioDuration(audioPath);
        
        // Extrair nome do arquivo de áudio
        const audioFilename = path.basename(audioPath);
        
        const audio = await this.audioController.criarAudio({
          idVideo: videoId,
          hash: fileHash,
          formato: cachedTranscription.metadata.formato,
          filename: audioFilename,
          tempo: Math.round(duration).toString()
        });
        
        await transcricaoService.createTranscricaoFromCache(
          {
            idAudio: audio.idAudio,
            textoTranscricao: cachedTranscription.texto,
            textoComInterlocutores: cachedTranscription.textoComInterlocutores,
            numeroInterlocutores: cachedTranscription.numeroInterlocutores,
            temDiarizacao: cachedTranscription.temDiarizacao,
            sumario: cachedTranscription.sumario || 'Recuperado do cache - processamento original já realizado'
          }
        );
        
        // Deletar apenas o arquivo original do upload (se for vídeo)
        if (audioPath !== filePath && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        
        // ✅ NÃO DELETAR audioPath!
        // Este arquivo precisa ficar para o player reproduzir!
        
        return;
      }
      
      
      const isAudioFile = this.audioController.isAudioFile(originalFilename);
      let audioPath: string;
      
      if (isAudioFile) {
        audioPath = filePath; // Usar diretamente o arquivo de áudio
      } else {
        audioPath = await this.audioController.extrairAudio(filePath, fileHash);
      }
      
      
      const validation = await audioPreprocessingService.validateAudioFormat(audioPath);
      
      if (!validation.isOptimal) {
        if (validation.issues.length > 0) {
        }
        if (validation.recommendations.length > 0) {
        }
      } else {
      }
      
      const processedAudioPath = await audioPreprocessingService.quickProcess(audioPath);
      
      // Capturar duração do áudio processado
      const duration = await audioPreprocessingService.getAudioDuration(processedAudioPath);
      
      // Extrair nome do arquivo de áudio processado
      const audioFilename = path.basename(processedAudioPath);
      
      const audio = await this.audioController.criarAudio({
        idVideo: videoId,
        hash: fileHash, // Usar hash do arquivo original para consistência
        formato: 'mp3', // Formato após pré-processamento
        filename: audioFilename,
        tempo: Math.round(duration).toString() // Duração em segundos
      });


      const transcricao = await transcricaoService.createTranscricaoWithRealAssemblyAI(
        processedAudioPath, // Usar áudio pré-processado ao invés do original
        originalFilename,
        {
          idAudio: audio.idAudio,
          sumario: 'Processamento com AssemblyAI Speaker Diarization Real + Pré-processamento de Áudio'
        }
      );

      
      
      await transcriptionCache.set(fileHash, {
        hash: fileHash,
        texto: transcricao.textoTranscricao,
        textoComInterlocutores: transcricao.textoComInterlocutores,
        numeroInterlocutores: transcricao.numeroInterlocutores,
        temDiarizacao: transcricao.temDiarizacao,
        sumario: transcricao.sumario,
        dataProcessamento: new Date(),
        metadata: {
          formato: 'wav',
          preprocessed: true,
          tamanhoOriginal: fs.statSync(filePath).size
        }
      });
      
      
      // Deletar arquivo original do upload
      fs.unlinkSync(filePath);
      
      // Deletar áudio extraído (se diferente do upload e do processado)
      if (audioPath !== filePath && audioPath !== processedAudioPath && fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }
      
      // ✅ NÃO DELETAR processedAudioPath! 
      // Este arquivo precisa ficar para o player reproduzir!
      
    } catch (error) {
      console.error(`❌ Erro no processamento do arquivo ID: ${videoId}:`, error);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }



  /**
   * Verifica status do processamento de um vídeo
   */
  public async verificarStatus(req: Request, res: Response): Promise<void> {
    try {
      const { videoId } = req.params;
      
      if (!videoId) {
        res.status(400).json({
          success: false,
          message: 'ID do vídeo é obrigatório'
        });
        return;
      }
      
      const video = await videoService.getVideoById(parseInt(videoId));
      
      if (!video) {
        res.status(404).json({
          success: false,
          message: 'Vídeo não encontrado'
        });
        return;
      }

      const hasAudio = !!video.audio;
      const hasTranscription = !!(video.audio?.transcricao);

      res.status(200).json({
        success: true,
        message: 'Status do processamento',
        data: {
          videoId: video.idVideo,
          hash: video.hash,
          status: {
            uploaded: true,
            audioExtracted: hasAudio,
            transcribed: hasTranscription,
            completed: hasTranscription
          },
          audio: video.audio ? {
            id: video.audio.idAudio,
            formato: video.audio.formato,
            transcricao: video.audio.transcricao ? {
              id: video.audio.transcricao.idTranscricao,
              texto: video.audio.transcricao.textoTranscricao,
              textoComInterlocutores: video.audio.transcricao.textoComInterlocutores,
              numeroInterlocutores: video.audio.transcricao.numeroInterlocutores,
              temDiarizacao: video.audio.transcricao.temDiarizacao,
              sumario: video.audio.transcricao.sumario,
              dataProcessamento: video.audio.transcricao.dataProcessamento
            } : null
          } : null
        }
      });
    } catch (error) {
      console.error('Erro ao verificar status:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }
}
