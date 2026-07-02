/**
 * 📝 Subtitle Service
 * Gera arquivos WebVTT e SRT a partir de timestamps de transcrição
 */

export interface Word {
  start: number;
  end: number;
  text: string;
  speaker?: string;
}

export class SubtitleService {
  
  /**
   * Gera arquivo WebVTT a partir de array de words
   * WebVTT é usado por players HTML5 com <track>
   */
  generateWebVTT(words: Word[], maxWordsPerCue: number = 10): string {
    let webvtt = 'WEBVTT\n\n';
    
    // Agrupar palavras em cues (legendas)
    const cues = this.groupWordsIntoCues(words, maxWordsPerCue);
    
    cues.forEach((cue, index) => {
      webvtt += `${index + 1}\n`;
      webvtt += `${this.formatTime(cue.start)} --> ${this.formatTime(cue.end)}\n`;
      webvtt += `${cue.text}\n\n`;
    });
    
    return webvtt;
  }

  /**
   * Gera arquivo SRT (SubRip) a partir de array de words
   * SRT é amplamente suportado por players de vídeo
   */
  generateSRT(words: Word[], maxWordsPerCue: number = 10): string {
    let srt = '';
    
    // Agrupar palavras em cues (legendas)
    const cues = this.groupWordsIntoCues(words, maxWordsPerCue);
    
    cues.forEach((cue, index) => {
      srt += `${index + 1}\n`;
      srt += `${this.formatTimeSRT(cue.start)} --> ${this.formatTimeSRT(cue.end)}\n`;
      srt += `${cue.text}\n\n`;
    });
    
    return srt;
  }

  /**
   * Agrupa palavras em cues/legendas
   * Cada cue tem no máximo maxWordsPerCue palavras ou duração máxima de 5 segundos
   */
  private groupWordsIntoCues(
    words: Word[], 
    maxWordsPerCue: number = 10
  ): Array<{ start: number; end: number; text: string }> {
    const cues: Array<{ start: number; end: number; text: string }> = [];
    const maxDuration = 5; // segundos
    
    let currentCue: Word[] = [];
    let cueStart = 0;
    
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!word) continue; // Safety check
      
      if (currentCue.length === 0) {
        cueStart = word.start;
      }
      
      currentCue.push(word);
      
      const cueEnd = word.end;
      const cueDuration = cueEnd - cueStart;
      
      // Criar cue se:
      // 1. Atingiu o número máximo de palavras
      // 2. Atingiu duração máxima
      // 3. É a última palavra
      const shouldCreateCue = 
        currentCue.length >= maxWordsPerCue ||
        cueDuration >= maxDuration ||
        i === words.length - 1;
      
      if (shouldCreateCue) {
        cues.push({
          start: cueStart,
          end: cueEnd,
          text: currentCue.map(w => w.text).join(' ')
        });
        currentCue = [];
      }
    }
    
    return cues;
  }

  /**
   * Formata tempo em formato WebVTT: 00:00:00.000
   */
  private formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    
    return `${this.pad(hours, 2)}:${this.pad(minutes, 2)}:${this.pad(secs, 2)}.${this.pad(ms, 3)}`;
  }

  /**
   * Formata tempo em formato SRT: 00:00:00,000 (vírgula em vez de ponto)
   */
  private formatTimeSRT(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    
    return `${this.pad(hours, 2)}:${this.pad(minutes, 2)}:${this.pad(secs, 2)},${this.pad(ms, 3)}`;
  }

  /**
   * Adiciona zeros à esquerda
   */
  private pad(num: number, size: number): string {
    let s = num.toString();
    while (s.length < size) s = '0' + s;
    return s;
  }

  /**
   * Gera WebVTT com identificação de speakers
   */
  generateWebVTTWithSpeakers(words: Word[], maxWordsPerCue: number = 10): string {
    let webvtt = 'WEBVTT\n\n';
    
    const cues = this.groupWordsIntoCuesWithSpeakers(words, maxWordsPerCue);
    
    cues.forEach((cue, index) => {
      webvtt += `${index + 1}\n`;
      webvtt += `${this.formatTime(cue.start)} --> ${this.formatTime(cue.end)}\n`;
      if (cue.speaker) {
        webvtt += `<v ${cue.speaker}>${cue.text}</v>\n\n`;
      } else {
        webvtt += `${cue.text}\n\n`;
      }
    });
    
    return webvtt;
  }

  /**
   * Agrupa palavras mantendo speakers juntos
   */
  private groupWordsIntoCuesWithSpeakers(
    words: Word[], 
    maxWordsPerCue: number = 10
  ): Array<{ start: number; end: number; text: string; speaker?: string }> {
    const cues: Array<{ start: number; end: number; text: string; speaker?: string }> = [];
    const maxDuration = 5; // segundos
    
    let currentCue: Word[] = [];
    let cueStart = 0;
    let currentSpeaker: string | undefined;
    
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!word) continue; // Safety check
      
      // Se mudou o speaker, criar novo cue
      if (word.speaker && word.speaker !== currentSpeaker && currentCue.length > 0) {
        const lastWord = currentCue[currentCue.length - 1];
        if (lastWord) {
          cues.push({
            start: cueStart,
            end: lastWord.end,
            text: currentCue.map(w => w.text).join(' '),
            speaker: currentSpeaker
          });
        }
        currentCue = [];
      }
      
      if (currentCue.length === 0) {
        cueStart = word.start;
        currentSpeaker = word.speaker;
      }
      
      currentCue.push(word);
      
      const cueEnd = word.end;
      const cueDuration = cueEnd - cueStart;
      
      const shouldCreateCue = 
        currentCue.length >= maxWordsPerCue ||
        cueDuration >= maxDuration ||
        i === words.length - 1;
      
      if (shouldCreateCue && currentCue.length > 0) {
        cues.push({
          start: cueStart,
          end: cueEnd,
          text: currentCue.map(w => w.text).join(' '),
          speaker: currentSpeaker
        });
        currentCue = [];
      }
    }
    
    return cues;
  }
}

export const subtitleService = new SubtitleService();
