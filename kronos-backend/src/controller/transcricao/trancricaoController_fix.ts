import { Request, Response } from 'express';
import { transcricaoService } from '../../service/transcricao/transcricaoService';
import { getTranscriptionService } from '../../service/transcricao/transcriptionAPIService';
import { pdfService } from '../../service/transcricao/pdfService';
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
    const primeirasFrases = texto.split('.').slice(0, 3).join('.') + '.';
    return primeirasFrases.length > 200 
      ? primeirasFrases.substring(0, 200) + '...' 
      : primeirasFrases;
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
}
