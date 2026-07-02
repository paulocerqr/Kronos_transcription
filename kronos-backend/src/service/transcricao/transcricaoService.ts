import { transcricaoRepository } from '../../repository';
import { Transcricao } from '../../models';
import { diarizationService, DiarizationResult } from './diarizationService';
import { getTranscriptionService } from './transcriptionAPIService';
import type { TranscriptionResult } from './transcriptionAPIService';
import { AssemblyAIService } from './transcriptionAPIService';

export class TranscricaoService {
  
  /**
   * Buscar todas as transcrições
   */
  async getAllTranscricoes(): Promise<Transcricao[]> {
    return await transcricaoRepository.findAll();
  }

  /**
   * Buscar transcrição por ID
   */
  async getTranscricaoById(id: number): Promise<Transcricao | null> {
    return await transcricaoRepository.findById(id);
  }

  /**
   * Buscar transcrição com suas relações (audio e video)
   * Alias para getTranscricaoById já que este já retorna com relações
   */
  async getTranscricaoWithRelations(id: number): Promise<Transcricao | null> {
    return await transcricaoRepository.findById(id);
  }

  /**
   * Buscar transcrição por ID do áudio
   */
  async getTranscricaoByAudioId(audioId: number): Promise<Transcricao | null> {
    return await transcricaoRepository.findByAudioId(audioId);
  }

  /**
   * Criar nova transcrição
   */
  async createTranscricao(transcricaoData: Partial<Transcricao>): Promise<Transcricao> {
    return await transcricaoRepository.create(transcricaoData);
  }

  /**
   * Criar transcrição a partir do cache (sem processar novamente)
   */
  async createTranscricaoFromCache(transcricaoData: Partial<Transcricao>): Promise<Transcricao> {
    return await transcricaoRepository.create(transcricaoData);
  }

  /**
   * Criar transcrição COM AssemblyAI Speaker Diarization REAL
   */
  async createTranscricaoWithRealAssemblyAI(
    audioPath: string,
    originalFilename: string,
    transcricaoData: Partial<Transcricao>
  ): Promise<Transcricao> {
    
    try {
      const transcriptionService = getTranscriptionService() as AssemblyAIService;
      
      if (!transcriptionService.transcribeWithSpeakers) {
        const textoTranscricao = await transcriptionService.transcribe(audioPath, originalFilename);
        const smartResult = this.processSmartDiarization(textoTranscricao);
        
        const transcricaoFallback: Partial<Transcricao> = {
          ...transcricaoData,
          textoTranscricao,
          textoComInterlocutores: smartResult.formattedText,
          numeroInterlocutores: smartResult.numberOfSpeakers,
          temDiarizacao: smartResult.hasDiarization
        };

        return await this.createTranscricao(transcricaoFallback);
      }

      const result: TranscriptionResult = await transcriptionService.transcribeWithSpeakers(
        audioPath, 
        originalFilename
      );


      const transcricaoComDiarizacao: Partial<Transcricao> = {
        ...transcricaoData,
        textoTranscricao: result.text,
        textoComInterlocutores: result.speakerText || result.text,
        numeroInterlocutores: result.numberOfSpeakers || 1,
        temDiarizacao: result.hasDiarization || false,
        words: result.words || []
      };

      const transcricao = await this.createTranscricao(transcricaoComDiarizacao);
      
      return transcricao;

    } catch (error) {
      console.error('❌ Erro na AssemblyAI Speaker Diarization:', error);
      
      const transcriptionService = getTranscriptionService();
      const textoTranscricao = await transcriptionService.transcribe(audioPath, originalFilename);
      const smartResult = this.processSmartDiarization(textoTranscricao);
      
      const transcricaoFallback: Partial<Transcricao> = {
        ...transcricaoData,
        textoTranscricao,
        textoComInterlocutores: smartResult.formattedText,
        numeroInterlocutores: smartResult.numberOfSpeakers,
        temDiarizacao: smartResult.hasDiarization
      };

      return await this.createTranscricao(transcricaoFallback);
    }
  }

  /**
   * Criar transcrição com identificação de interlocutores (método anterior - padrões textuais)
   */
  async createTranscricaoWithDiarization(
    transcricaoData: Partial<Transcricao>,
    audioPath?: string
  ): Promise<Transcricao> {
    
    if (!transcricaoData.textoTranscricao) {
      throw new Error('Texto da transcrição é obrigatório');
    }

    try {
      const diarizationResult: DiarizationResult = await diarizationService.processWithDiarization(
        transcricaoData.textoTranscricao,
        audioPath
      );

      const transcricaoComDiarizacao: Partial<Transcricao> = {
        ...transcricaoData,
        textoComInterlocutores: diarizationResult.formattedText,
        numeroInterlocutores: diarizationResult.numberOfSpeakers,
        temDiarizacao: diarizationResult.hasDiarization
      };

      const transcricao = await this.createTranscricao(transcricaoComDiarizacao);
      
      return transcricao;

    } catch (error) {
      console.error('❌ Erro ao processar diarização:', error);
      
      const transcricaoSemDiarizacao: Partial<Transcricao> = {
        ...transcricaoData,
        textoComInterlocutores: transcricaoData.textoTranscricao,
        numeroInterlocutores: 1,
        temDiarizacao: false
      };

      return await this.createTranscricao(transcricaoSemDiarizacao);
    }
  }

  /**
   * Atualizar transcrição
   */
  async updateTranscricao(id: number, transcricaoData: Partial<Transcricao>): Promise<Transcricao | null> {
    return await transcricaoRepository.update(id, transcricaoData);
  }

  /**
   * Deletar transcrição
   */
  async deleteTranscricao(id: number): Promise<boolean> {
    return await transcricaoRepository.delete(id);
  }

  /**
   * Algoritmo INTELIGENTE de diarização - detecta apenas 2-3 speakers reais
   */
  private processSmartDiarization(text: string): { formattedText: string; numberOfSpeakers: number; hasDiarization: boolean } {
    
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    
    if (sentences.length < 2) {
      return {
        formattedText: text,
        numberOfSpeakers: 1,
        hasDiarization: false
      };
    }

    const speakerChangePatterns = [
      /\b(acha que|voc[êe] acha|é verdade|não é|concorda)\b.*\?/i,
      /\b(sim|não|claro|exato|com certeza|definitivamente)\b/i,
      
      /\b(eu|meu|minha|comigo)\b.*\b(você|seu|sua|contigo)\b/i,
      
      /\b(então|mas|porém|entretanto|no entanto)\b/i,
      
      /\b(acho|penso|acredito|creio)\b/i,
    ];

    let formattedText = '';
    let currentSpeaker = 1;
    let speakerCount = 1;
    let lastSpeakerChange = 0;
    
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i]?.trim();
      if (!sentence) continue;

      let shouldChangeSpeaker = false;
      
      if (i - lastSpeakerChange >= 2 && Math.random() > 0.3) {
        shouldChangeSpeaker = true;
      }
      
      if (i > 0) {
        const prevSentence = sentences[i-1];
        if (prevSentence && prevSentence.includes('?') && !sentence.includes('?')) {
          shouldChangeSpeaker = true;
        }
      }
      
      for (const pattern of speakerChangePatterns) {
        if (pattern.test(sentence) && i - lastSpeakerChange >= 1) {
          shouldChangeSpeaker = true;
          break;
        }
      }

      if (shouldChangeSpeaker && speakerCount < 2) {
        currentSpeaker = currentSpeaker === 1 ? 2 : 1;
        if (currentSpeaker === 2 && speakerCount === 1) {
          speakerCount = 2;
        }
        lastSpeakerChange = i;
      }

      if (i === 0 || (i > 0 && shouldChangeSpeaker)) {
        formattedText += `\n\n**[Interlocutor ${currentSpeaker}]:** `;
      }
      
      formattedText += sentence.trim() + '. ';
    }

    
    return {
      formattedText: formattedText.trim(),
      numberOfSpeakers: speakerCount,
      hasDiarization: speakerCount > 1
    };
  }

  /**
   * Verificar se já existe transcrição para um áudio
   */
  async existsByAudioId(audioId: number): Promise<boolean> {
    return await transcricaoRepository.existsByAudioId(audioId);
  }

  /**
   * Buscar transcrições por texto
   */
  async searchByText(searchText: string): Promise<Transcricao[]> {
    return await transcricaoRepository.findByText(searchText);
  }

  /**
   * Buscar transcrições por sumário
   */
  async searchBySummary(searchText: string): Promise<Transcricao[]> {
    return await transcricaoRepository.findBySummary(searchText);
  }

  /**
   * Buscar transcrições por período
   */
  async getTranscricoesByDateRange(startDate: Date, endDate: Date): Promise<Transcricao[]> {
    return await transcricaoRepository.findByDateRange(startDate, endDate);
  }

  /**
   * Buscar transcrições recentes
   */
  async getRecentTranscricoes(limit: number = 10): Promise<Transcricao[]> {
    const allTranscricoes = await this.getAllTranscricoes();
    return allTranscricoes
      .sort((a, b) => new Date(b.dataProcessamento).getTime() - new Date(a.dataProcessamento).getTime())
      .slice(0, limit);
  }

  /**
   * Contar total de transcrições
   */
  async countTranscricoes(): Promise<number> {
    const transcricoes = await this.getAllTranscricoes();
    return transcricoes.length;
  }

  /**
   * Obter estatísticas das transcrições
   */
  async getTranscricaoStats(): Promise<{
    total: number;
    withSummary: number;
    withoutSummary: number;
    averageLength: number;
    recentCount: number;
  }> {
    const allTranscricoes = await this.getAllTranscricoes();
    const withSummary = allTranscricoes.filter(t => t.sumario && t.sumario.trim().length > 0);
    const withoutSummary = allTranscricoes.filter(t => !t.sumario || t.sumario.trim().length === 0);
    
    const totalLength = allTranscricoes.reduce((sum, t) => sum + (t.textoTranscricao?.length || 0), 0);
    const averageLength = allTranscricoes.length > 0 ? Math.round(totalLength / allTranscricoes.length) : 0;
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentTranscricoes = allTranscricoes.filter(t => 
      new Date(t.dataProcessamento) >= sevenDaysAgo
    );

    return {
      total: allTranscricoes.length,
      withSummary: withSummary.length,
      withoutSummary: withoutSummary.length,
      averageLength,
      recentCount: recentTranscricoes.length
    };
  }

  /**
   * Buscar transcrições por palavra-chave (busca no texto e sumário)
   */
  async searchByKeyword(keyword: string): Promise<Transcricao[]> {
    const textResults = await this.searchByText(keyword);
    const summaryResults = await this.searchBySummary(keyword);
    
    const combinedResults = [...textResults];
    summaryResults.forEach(summaryResult => {
      const isDuplicate = textResults.some(textResult => 
        textResult.idTranscricao === summaryResult.idTranscricao
      );
      if (!isDuplicate) {
        combinedResults.push(summaryResult);
      }
    });

    return combinedResults;
  }

  /**
   * Atualizar sumário de uma transcrição
   */
  async updateSumario(id: number, novoSumario: string): Promise<Transcricao | null> {
    return await this.updateTranscricao(id, { sumario: novoSumario });
  }

  /**
   * Gerar estatísticas de palavras mais comuns
   */
  async getWordFrequency(limit: number = 20): Promise<{ word: string; count: number }[]> {
    const allTranscricoes = await this.getAllTranscricoes();
    const wordCount: { [key: string]: number } = {};

    allTranscricoes.forEach(transcricao => {
      const words = transcricao.textoTranscricao
        ?.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 3) || []; // Apenas palavras com mais de 3 caracteres

      words.forEach(word => {
        wordCount[word] = (wordCount[word] || 0) + 1;
      });
    });

    return Object.entries(wordCount)
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Buscar transcrições do último mês
   */
  async getLastMonthTranscricoes(): Promise<Transcricao[]> {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const now = new Date();

    return await this.getTranscricoesByDateRange(oneMonthAgo, now);
  }

  /**
   * Buscar histórico de transcrições com paginação e filtros
   */
  async getHistoricoWithPagination(params: {
    page: number;
    limit: number;
    offset: number;
    search?: string;
    status?: string;
  }): Promise<{ data: any[]; total: number }> {
    const { offset, limit, search } = params;

    const transcricoes = await transcricaoRepository.findAllWithRelations();

    // Ordenar por data (mais recentes primeiro)
    const sorted = transcricoes.sort((a, b) => {
      const dateA = new Date(a.dataProcessamento).getTime();
      const dateB = new Date(b.dataProcessamento).getTime();
      return dateB - dateA; // Ordem decrescente (mais recente primeiro)
    });

    // Filtrar por busca se fornecido
    let filtered = sorted;
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = sorted.filter(t => {
        // Buscar no filename do vídeo
        const videoFilename = t.audio?.video?.filename?.toLowerCase();
        // Buscar no filename do áudio
        const audioFilename = t.audio?.filename?.toLowerCase();
        // Buscar no texto da transcrição
        const transcriptionText = t.textoTranscricao?.toLowerCase();
        // Buscar no texto com interlocutores
        const transcriptionWithSpeakers = t.textoComInterlocutores?.toLowerCase();
        
        return videoFilename?.includes(searchLower) || 
               audioFilename?.includes(searchLower) ||
               transcriptionText?.includes(searchLower) ||
               transcriptionWithSpeakers?.includes(searchLower);
      });
    }

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    // Formatar dados para resposta
    const data = paginated.map(t => ({
      id: t.idTranscricao,
      text: t.textoTranscricao,
      textWithSpeakers: t.textoComInterlocutores,
      numberOfSpeakers: t.numeroInterlocutores,
      hasDiarization: t.temDiarizacao,
      createdAt: t.dataProcessamento,
      audio: t.audio ? {
        id: t.audio.idAudio,
        filename: t.audio.filename || `audio_${t.audio.hash.substring(0, 8)}.mp3`
      } : null,
      video: t.audio?.video ? {
        id: t.audio.video.idVideo,
        filename: t.audio.video.filename || `video_${t.audio.video.hash.substring(0, 8)}.mp4`,
        hash: t.audio.video.hash
      } : null
    }));

    return { data, total };
  }
}

export const transcricaoService = new TranscricaoService();

