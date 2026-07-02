/**
 * Serviço de Diarização - Identificação de Interlocutores
 * 
 * Este serviço é responsável por:
 * 1. Identificar diferentes interlocutores no áudio
 * 2. Formatar a transcrição com marcação de interlocutores  
 * 3. Aplicar algoritmos de detecção de mudança de voz
 * 4. Integrar com APIs de diarização quando disponíveis
 */

export interface DiarizationResult {
  formattedText: string;
  speakerSegments: SpeakerSegment[];
  numberOfSpeakers: number;
  hasDiarization: boolean;
}

export interface SpeakerSegment {
  speakerId: string;
  startTime: number; // em segundos
  endTime: number;   // em segundos
  text: string;
  confidence: number; // 0-1
}

export class DiarizationService {
  
  /**
   * Processa transcrição aplicando identificação de interlocutores
   */
  async processWithDiarization(
    plainText: string, 
    audioPath?: string
  ): Promise<DiarizationResult> {
    
    try {
      const result = await this.analyzeSpeakerChanges(plainText);
      
      return result;
      
    } catch (error) {
      console.error('❌ Erro na diarização:', error);
      
      return {
        formattedText: plainText,
        speakerSegments: [{
          speakerId: 'Interlocutor 1',
          startTime: 0,
          endTime: 0,
          text: plainText,
          confidence: 0.5
        }],
        numberOfSpeakers: 1,
        hasDiarization: false
      };
    }
  }

  /**
   * Analisa mudanças de interlocutor baseado em padrões de texto
   */
  private async analyzeSpeakerChanges(text: string): Promise<DiarizationResult> {
    
    const sentences = this.splitIntoSentences(text);
    
    
    const segments = this.detectSpeakerSegments(sentences);
    const formattedText = this.formatWithSpeakers(segments);
    
    const uniqueSpeakers = new Set(segments.map(s => s.speakerId));
    
    return {
      formattedText,
      speakerSegments: segments,
      numberOfSpeakers: uniqueSpeakers.size,
      hasDiarization: uniqueSpeakers.size > 1
    };
  }

  /**
   * Divide o texto em sentenças preservando a pontuação
   */
  private splitIntoSentences(text: string): string[] {
    const sentenceRegex = /[.!?]+\s*(?=[A-ZÁÉÍÓÚÀÈÌÒÙÂÊÎÔÛÃÕÇ]|$)/g;
    
    const sentences = text.split(sentenceRegex)
      .map(s => s.trim())
      .filter(s => s.length > 0);
    
    return sentences;
  }

  /**
   * Detecta segmentos de diferentes interlocutores
   */
  private detectSpeakerSegments(sentences: string[]): SpeakerSegment[] {
    const segments: SpeakerSegment[] = [];
    let currentSpeaker = 'Interlocutor 1';
    let speakerCount = 1;
    
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      
      if (!sentence) continue; // Pular sentenças vazias
      
      const shouldChangeSpeaker = this.shouldChangeSpeaker(
        sentence, 
        sentences[i - 1], 
        sentences[i + 1]
      );
      
      if (shouldChangeSpeaker && segments.length > 0) {
        speakerCount++;
        currentSpeaker = `Interlocutor ${speakerCount}`;
      }
      
      segments.push({
        speakerId: currentSpeaker,
        startTime: i * 3, // Estimativa: ~3 segundos por sentença
        endTime: (i + 1) * 3,
        text: sentence,
        confidence: this.calculateConfidence(sentence)
      });
    }
    
    return this.mergeConsecutiveSpeakers(segments);
  }

  /**
   * Determina se deve haver mudança de interlocutor
   */
  private shouldChangeSpeaker(
    currentSentence: string, 
    previousSentence?: string, 
    nextSentence?: string
  ): boolean {
    if (!previousSentence) return false;
    
    
    if (previousSentence.includes('?') && !currentSentence.includes('?')) {
      return true;
    }
    
    const previousHasFirstPerson = /\b(eu|meu|minha|me|mim)\b/i.test(previousSentence);
    const currentHasSecondPerson = /\b(você|seu|sua|te|ti)\b/i.test(currentSentence);
    
    if (previousHasFirstPerson && currentHasSecondPerson) {
      return true;
    }
    
    const subjectChange = this.detectSubjectChange(previousSentence, currentSentence);
    if (subjectChange > 0.7) {
      return true;
    }
    
    const agreementPatterns = /^(sim|não|claro|certo|exato|concordo|discordo)/i;
    if (agreementPatterns.test(currentSentence.trim())) {
      return true;
    }
    
    const tenseChange = this.detectTenseChange(previousSentence, currentSentence);
    if (tenseChange) {
      return true;
    }
    
    return false;
  }

  /**
   * Detecta mudança de assunto entre sentenças
   */
  private detectSubjectChange(sentence1: string, sentence2: string): number {
    const words1 = this.extractKeywords(sentence1);
    const words2 = this.extractKeywords(sentence2);
    
    const intersection = words1.filter(w => words2.includes(w));
    const union = [...new Set([...words1, ...words2])];
    
    return 1 - (intersection.length / union.length);
  }

  /**
   * Extrai palavras-chave importantes da sentença
   */
  private extractKeywords(sentence: string): string[] {
    const stopWords = new Set([
      'a', 'o', 'e', 'é', 'de', 'do', 'da', 'em', 'um', 'uma', 'que', 'para', 
      'com', 'se', 'na', 'por', 'mais', 'as', 'os', 'como', 'mas', 'foi', 
      'ao', 'ele', 'das', 'tem', 'à', 'seu', 'sua', 'ou', 'ser', 'quando',
      'muito', 'há', 'nos', 'já', 'está', 'eu', 'também', 'só', 'pelo',
      'pela', 'até', 'isso', 'ela', 'entre', 'era', 'depois', 'sem', 'mesmo'
    ]);
    
    return sentence
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word));
  }

  /**
   * Detecta mudança de tempo verbal
   */
  private detectTenseChange(sentence1: string, sentence2: string): boolean {
    const pastTense = /\b(foi|eram|tinha|estava|fez|disse|aconteceu)\b/i;
    const presentTense = /\b(é|são|está|tem|faz|diz|acontece)\b/i;
    const futureTense = /\b(será|vai|irá|fará|dirá|acontecerá)\b/i;
    
    const getTense = (sentence: string) => {
      if (futureTense.test(sentence)) return 'future';
      if (pastTense.test(sentence)) return 'past';
      if (presentTense.test(sentence)) return 'present';
      return 'unknown';
    };
    
    const tense1 = getTense(sentence1);
    const tense2 = getTense(sentence2);
    
    return tense1 !== 'unknown' && tense2 !== 'unknown' && tense1 !== tense2;
  }

  /**
   * Calcula confiança na identificação do interlocutor
   */
  private calculateConfidence(sentence: string): number {
    let confidence = 0.5; // Base
    
    if (sentence.includes('?')) confidence += 0.2; // Pergunta
    if (/\b(eu|meu|minha)\b/i.test(sentence)) confidence += 0.1; // Primeira pessoa
    if (/\b(você|seu|sua)\b/i.test(sentence)) confidence += 0.1; // Segunda pessoa
    if (sentence.length > 50) confidence += 0.1; // Sentença mais longa
    
    return Math.min(confidence, 1.0);
  }

  /**
   * Agrupa sentenças consecutivas do mesmo interlocutor
   */
  private mergeConsecutiveSpeakers(segments: SpeakerSegment[]): SpeakerSegment[] {
    if (segments.length === 0) return segments;
    
    const merged: SpeakerSegment[] = [];
    const firstSegment = segments[0];
    if (!firstSegment) return segments;
    
    let current: SpeakerSegment = {
      speakerId: firstSegment.speakerId,
      startTime: firstSegment.startTime,
      endTime: firstSegment.endTime,
      text: firstSegment.text,
      confidence: firstSegment.confidence
    };
    
    for (let i = 1; i < segments.length; i++) {
      const segment = segments[i];
      
      if (!segment) continue;
      
      if (segment.speakerId === current.speakerId) {
        current.text += ' ' + segment.text;
        current.endTime = segment.endTime;
        current.confidence = (current.confidence + segment.confidence) / 2;
      } else {
        merged.push(current);
        current = { ...segment };
      }
    }
    
    merged.push(current); // Adicionar o último
    return merged;
  }

  /**
   * Formata o texto com marcação de interlocutores
   */
  private formatWithSpeakers(segments: SpeakerSegment[]): string {
    let formattedText = '';
    let lastSpeaker = '';
    
    for (const segment of segments) {
      if (segment.speakerId !== lastSpeaker) {
        formattedText += `\n\n**[${segment.speakerId}]:** `;
        lastSpeaker = segment.speakerId;
      } else {
        formattedText += ' ';
      }
      
      formattedText += segment.text;
    }
    
    return formattedText.trim();
  }

  /**
   * Integração futura com AssemblyAI Diarization
   */
  async processWithAssemblyAIDiarization(audioPath: string): Promise<DiarizationResult> {
    
    
    throw new Error('AssemblyAI Diarization não implementado ainda');
  }
}

export const diarizationService = new DiarizationService();
