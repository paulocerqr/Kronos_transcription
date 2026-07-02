import { Request, Response } from 'express';
import { transcricaoService } from '../../service/transcricao/transcricaoService';
import { getTranscriptionService } from '../../service/transcricao/transcriptionAPIService';
import { pdfService } from '../../service/transcricao/pdfService';
import { subtitleService } from '../../service/transcricao/subtitleService';
import * as path from 'path';

export class TranscricaoController {
  
  /**
   * Lista todas as transcrições
   */
  public async listarTranscricoes(req: Request, res: Response): Promise<void> {
    try {
      const transcricoes = await transcricaoService.getAllTranscricoes();
      
      res.status(200).json({
        success: true,
        message: 'Lista de transcrições carregada com sucesso',
        data: {
          count: transcricoes.length,
          transcricoes: transcricoes.map(transcricao => ({
            id: transcricao.idTranscricao,
            texto: transcricao.textoTranscricao,
            sumario: transcricao.sumario,
            dataProcessamento: transcricao.dataProcessamento,
            audioId: transcricao.idAudio
          }))
        }
      });
    } catch (error) {
      console.error('Erro ao listar transcrições:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Endpoint de debug: Verifica se um arquivo existe em /uploads
   * GET /api/uploads/check/:filename
   */
  public async checkUpload(req: Request, res: Response): Promise<void> {
    try {
      const { filename } = req.params;
      if (!filename) {
        res.status(400).json({ success: false, message: 'Filename obrigatório' });
        return;
      }

      const filePath = path.join(process.cwd(), 'uploads', filename);
      const fs = require('fs');
      const exists = fs.existsSync(filePath);

      res.status(200).json({ success: true, filename, exists, path: filePath });
    } catch (error) {
      console.error('Erro em checkUpload:', error);
      res.status(500).json({ success: false, message: 'Erro interno' });
    }
  }

  /**
   * Buscar transcrição por ID
   */
  public async buscarTranscricaoPorId(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricao = await transcricaoService.getTranscricaoById(parseInt(id));
      
      if (!transcricao) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Transcrição encontrada',
        data: {
          id: transcricao.idTranscricao,
          texto: transcricao.textoTranscricao,
          sumario: transcricao.sumario,
          dataProcessamento: transcricao.dataProcessamento,
          audioId: transcricao.idAudio
        }
      });
    } catch (error) {
      console.error('Erro ao buscar transcrição:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Faz transcrição usando OpenAI Whisper, AssemblyAI ou simulação
   */
  public async realizarTranscricao(audioPath: string, originalFilename: string): Promise<string> {
    
    const transcriptionService = getTranscriptionService();
    
    const result = await transcriptionService.transcribe(audioPath, originalFilename);
    return result;
  }

  /**
   * Gera sumário básico do texto
   */
  public gerarSumario(texto: string): string {
    const palavras = texto.split(' ');
    const numPalavras = palavras.length;
    const linhas = texto.split('\n').length;
    
    return `Transcrição com ${numPalavras} palavras distribuídas em ${linhas} linhas. Processamento concluído com sucesso.`;
  }

  /**
   * Criar nova transcrição
   */
  public async criarTranscricao(req: Request, res: Response): Promise<void> {
    try {
      const { idAudio, textoTranscricao, sumario } = req.body;
      
      if (!idAudio || !textoTranscricao) {
        res.status(400).json({
          success: false,
          message: 'ID do áudio e texto da transcrição são obrigatórios'
        });
        return;
      }

      const novaTranscricao = await transcricaoService.createTranscricao({
        idAudio: parseInt(idAudio),
        textoTranscricao,
        sumario: sumario || this.gerarSumario(textoTranscricao)
      });

      res.status(201).json({
        success: true,
        message: 'Transcrição criada com sucesso',
        data: {
          id: novaTranscricao.idTranscricao,
          texto: novaTranscricao.textoTranscricao,
          sumario: novaTranscricao.sumario,
          dataProcessamento: novaTranscricao.dataProcessamento,
          audioId: novaTranscricao.idAudio
        }
      });
    } catch (error) {
      console.error('Erro ao criar transcrição:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Atualizar transcrição
   */
  public async atualizarTranscricao(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { textoTranscricao, sumario } = req.body;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricaoAtualizada = await transcricaoService.updateTranscricao(parseInt(id), {
        textoTranscricao,
        sumario
      });

      if (!transcricaoAtualizada) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada para atualização'
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Transcrição atualizada com sucesso',
        data: {
          id: transcricaoAtualizada.idTranscricao,
          texto: transcricaoAtualizada.textoTranscricao,
          sumario: transcricaoAtualizada.sumario,
          dataProcessamento: transcricaoAtualizada.dataProcessamento,
          audioId: transcricaoAtualizada.idAudio
        }
      });
    } catch (error) {
      console.error('Erro ao atualizar transcrição:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Deletar transcrição
   */
  public async deletarTranscricao(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      await transcricaoService.deleteTranscricao(parseInt(id));

      res.status(200).json({
        success: true,
        message: 'Transcrição deletada com sucesso'
      });
    } catch (error) {
      console.error('Erro ao deletar transcrição:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Baixar transcrição em PDF
   */
  public async baixarPDFTranscricao(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricao = await transcricaoService.getTranscricaoById(parseInt(id));
      
      if (!transcricao) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada'
        });
        return;
      }


      const pdfBuffer = await pdfService.gerarPDFBuffer(transcricao);

      const filename = `transcricao_${transcricao.idTranscricao}_${Date.now()}.pdf`;

      res.header('Content-Type', 'application/pdf');
      res.header('Content-Disposition', `attachment; filename="${filename}"`);
      res.header('Content-Length', pdfBuffer.length.toString());

      res.send(pdfBuffer);


    } catch (error) {
      console.error('❌ Erro ao gerar PDF da transcrição:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao gerar PDF da transcrição',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Retorna o histórico de transcrições com paginação e filtros
   */
  public async getHistorico(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      // Filtros opcionais
      const search = req.query.search as string;
      const status = req.query.status as string;

      const historico = await transcricaoService.getHistoricoWithPagination({
        page,
        limit,
        offset,
        search,
        status
      });

      res.status(200).json({
        success: true,
        message: 'Histórico de transcrições carregado com sucesso',
        data: historico.data,
        pagination: {
          page,
          limit,
          total: historico.total,
          totalPages: Math.ceil(historico.total / limit)
        }
      });


    } catch (error) {
      console.error('❌ Erro ao buscar histórico de transcrições:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao buscar histórico de transcrições',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * 🎵 Retorna dados completos para o player com sincronização
   * Endpoint: GET /api/transcricoes/:id/player
   */
  public async getPlayerData(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricao = await transcricaoService.getTranscricaoById(parseInt(id));
      
      if (!transcricao) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada'
        });
        return;
      }

      // Carregar relações (audio e video)
      const transcricaoCompleta = await transcricaoService.getTranscricaoWithRelations(parseInt(id));
      
      if (!transcricaoCompleta || !transcricaoCompleta.audio) {
        res.status(404).json({
          success: false,
          message: 'Áudio associado não encontrado'
        });
        return;
      }

      // Gerar URL do áudio (assumindo que está em uploads/)
  // Prefer /api/uploads so requests go through Traefik when in production
  const audioUrl = `/api/uploads/${transcricaoCompleta.audio.filename}`;
      
      // Converter tempo de interval para segundos
      let durationInSeconds = 0;
      if (transcricaoCompleta.audio.tempo) {
        const tempo = transcricaoCompleta.audio.tempo;
        
        // Verificar se é um objeto {hours, minutes, seconds} (TypeORM interval)
        if (typeof tempo === 'object' && tempo !== null) {
          const hours = (tempo as any).hours || 0;
          const minutes = (tempo as any).minutes || 0;
          const seconds = (tempo as any).seconds || 0;
          durationInSeconds = hours * 3600 + minutes * 60 + seconds;
        } 
        // Se for string no formato "HH:MM:SS" ou "MM:SS"
        else if (typeof tempo === 'string') {
          const timeStr = tempo.toString();
          const parts = timeStr.split(':').map(Number);
          
          if (parts.length === 3 && parts[0] !== undefined && parts[1] !== undefined && parts[2] !== undefined) {
            // HH:MM:SS
            durationInSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
          } else if (parts.length === 2 && parts[0] !== undefined && parts[1] !== undefined) {
            // MM:SS
            durationInSeconds = parts[0] * 60 + parts[1];
          } else if (parts.length === 1 && parts[0] !== undefined) {
            // Apenas segundos
            durationInSeconds = parts[0];
          }
        }
      }
      
      // Se não tiver words, gerar timestamps básicos a partir do texto
      let transcriptParts = transcricaoCompleta.words || [];
      
      if (!transcriptParts || transcriptParts.length === 0) {
        // Gerar timestamps simulados baseados no texto
        transcriptParts = this.generateFallbackTimestamps(
          transcricaoCompleta.textoTranscricao,
          transcricaoCompleta.temDiarizacao ? transcricaoCompleta.textoComInterlocutores : undefined
        );
      }

      res.status(200).json({
        success: true,
        message: 'Dados do player carregados com sucesso',
        data: {
          id: transcricaoCompleta.idTranscricao,
          audioUrl: audioUrl,
          transcriptParts: transcriptParts,
          metadata: {
            filename: transcricaoCompleta.audio.filename,
            duration: durationInSeconds, // Duração em segundos
            durationFormatted: transcricaoCompleta.audio.tempo, // Duração formatada (HH:MM:SS)
            format: transcricaoCompleta.audio.formato,
            processedAt: transcricaoCompleta.dataProcessamento,
            hasSpeakers: transcricaoCompleta.temDiarizacao,
            numberOfSpeakers: transcricaoCompleta.numeroInterlocutores,
            summary: transcricaoCompleta.sumario
          },
          fullText: transcricaoCompleta.textoTranscricao,
          speakerText: transcricaoCompleta.textoComInterlocutores
        }
      });

    } catch (error) {
      console.error('❌ Erro ao buscar dados do player:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao buscar dados do player',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Gera timestamps de fallback quando a API não retornou words
   * Distribui uniformemente o texto ao longo do tempo estimado
   */
  private generateFallbackTimestamps(
    text: string,
    speakerText?: string
  ): Array<{ start: number; end: number; text: string; speaker?: string }> {
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const avgWordDuration = 0.5; // 0.5 segundos por palavra (estimativa)
    
    const timestamps: Array<{ start: number; end: number; text: string; speaker?: string }> = [];
    
    let currentTime = 0;
    for (const word of words) {
      const duration = avgWordDuration;
      timestamps.push({
        text: word,
        start: currentTime,
        end: currentTime + duration,
        speaker: undefined // Poderia extrair do speakerText se necessário
      });
      currentTime += duration;
    }
    
    return timestamps;
  }

  /**
   * 📥 Download de legenda WebVTT
   * Endpoint: GET /api/transcricoes/:id/download-webvtt
   */
  public async downloadWebVTT(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricao = await transcricaoService.getTranscricaoById(parseInt(id));
      
      if (!transcricao) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada'
        });
        return;
      }

      // Usar words se disponível, senão gerar fallback
      const words = transcricao.words && transcricao.words.length > 0
        ? transcricao.words
        : this.generateFallbackTimestamps(transcricao.textoTranscricao);

      // Gerar WebVTT
      const webvtt = transcricao.temDiarizacao
        ? subtitleService.generateWebVTTWithSpeakers(words)
        : subtitleService.generateWebVTT(words);

      const filename = `transcricao_${transcricao.idTranscricao}.vtt`;

      res.header('Content-Type', 'text/vtt; charset=utf-8');
      res.header('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(webvtt);

    } catch (error) {
      console.error('❌ Erro ao gerar WebVTT:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao gerar arquivo WebVTT',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * 📥 Download de legenda SRT
   * Endpoint: GET /api/transcricoes/:id/download-srt
   */
  public async downloadSRT(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricao = await transcricaoService.getTranscricaoById(parseInt(id));
      
      if (!transcricao) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada'
        });
        return;
      }

      // Usar words se disponível, senão gerar fallback
      const words = transcricao.words && transcricao.words.length > 0
        ? transcricao.words
        : this.generateFallbackTimestamps(transcricao.textoTranscricao);

      // Gerar SRT
      const srt = subtitleService.generateSRT(words);

      const filename = `transcricao_${transcricao.idTranscricao}.srt`;

      res.header('Content-Type', 'application/x-subrip; charset=utf-8');
      res.header('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(srt);

    } catch (error) {
      console.error('❌ Erro ao gerar SRT:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao gerar arquivo SRT',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * 📥 Download do arquivo de áudio original
   * Endpoint: GET /api/transcricoes/:id/download-audio
   */
  public async downloadAudio(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID da transcrição é obrigatório'
        });
        return;
      }

      const transcricao = await transcricaoService.getTranscricaoWithRelations(parseInt(id));
      
      if (!transcricao) {
        res.status(404).json({
          success: false,
          message: 'Transcrição não encontrada'
        });
        return;
      }

      if (!transcricao.audio) {
        res.status(404).json({
          success: false,
          message: 'Áudio associado não encontrado'
        });
        return;
      }

  const audioPath = path.join(process.cwd(), 'uploads', transcricao.audio.filename);
      const fs = require('fs');

      // Verificar se o arquivo existe
      if (!fs.existsSync(audioPath)) {
        res.status(404).json({
          success: false,
          message: 'Arquivo de áudio não encontrado no servidor'
        });
        return;
      }

      // Nome do arquivo para download (usa filename do áudio)
      const downloadFilename = transcricao.audio.filename;

  // Try to determine mime type from extension
  const ext = path.extname(downloadFilename).toLowerCase();
  const contentType = ext === '.wav' ? 'audio/wav' : ext === '.mp3' ? 'audio/mpeg' : 'application/octet-stream';
  res.header('Content-Type', contentType);
      res.header('Content-Disposition', `attachment; filename="${downloadFilename}"`);
      res.sendFile(audioPath);

    } catch (error) {
      console.error('❌ Erro ao baixar áudio:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao baixar arquivo de áudio',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }
}
