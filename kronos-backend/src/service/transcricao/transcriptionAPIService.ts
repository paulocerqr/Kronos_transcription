export interface TranscriptionResult {
  text: string;
  speakerText?: string;
  numberOfSpeakers?: number;
  hasDiarization?: boolean;
  words?: Array<{ start: number; end: number; text: string; speaker?: string }>;
}

export interface TranscriptionService {
  transcribe(audioPath: string, originalFilename: string): Promise<string>;
  transcribeWithSpeakers?(audioPath: string, originalFilename: string): Promise<TranscriptionResult>;
  isAvailable(): boolean;
}

export class OpenAIWhisperService implements TranscriptionService {
  isAvailable(): boolean {
    return false; // Temporariamente desabilitado
  }

  async transcribe(audioPath: string, originalFilename: string): Promise<string> {
    throw new Error('OpenAI service temporariamente desabilitado');
  }
}

export class AssemblyAIService implements TranscriptionService {
  private apiKey: string = '4dbde15c8fee4a28998bfbde6ad3cf6b';

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async transcribe(audioPath: string, originalFilename: string): Promise<string> {
    try {
      const uploadUrl = await this.uploadFile(audioPath);
      const transcriptId = await this.requestTranscription(uploadUrl);
      const transcription = await this.waitForTranscription(transcriptId);
      return transcription;
    } catch (error) {
      console.error('❌ Erro na transcrição AssemblyAI:', error);
      throw new Error(`Falha na transcrição AssemblyAI: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  }

  async transcribeWithSpeakers(audioPath: string, originalFilename: string): Promise<TranscriptionResult> {
    try {
      const uploadUrl = await this.uploadFile(audioPath);
      const transcriptId = await this.requestTranscription(uploadUrl);
      const fullResult = await this.waitForTranscriptionWithSpeakers(transcriptId);
      return fullResult;
    } catch (error) {
      console.error('❌ Erro na diarização AssemblyAI:', error);
      throw new Error(`Falha na diarização AssemblyAI: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  }

  private async uploadFile(audioPath: string): Promise<string> {
    try {
      const fs = require('fs');
      const audioData = fs.readFileSync(audioPath);
      const response = await fetch('https://api.assemblyai.com/v2/upload', {
        method: 'POST',
        headers: {
          'authorization': this.apiKey!,
          'content-type': 'application/octet-stream'
        },
        body: audioData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ AssemblyAI upload error:', response.status, errorText);
        throw new Error(`Upload failed: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json() as { upload_url: string };
      return data.upload_url;
    } catch (error) {
      console.error('❌ Error uploading file to AssemblyAI:', error);
      throw error;
    }
  }

  private async requestTranscription(audioUrl: string): Promise<string> {
    const maxSpeakers = parseInt(process.env.ASSEMBLYAI_SPEAKERS_EXPECTED || process.env.MAX_SPEAKERS || '15', 10);
    const response = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        'authorization': this.apiKey!,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        audio_url: audioUrl,
        language_code: 'pt',
        speaker_labels: true,
        speakers_expected: maxSpeakers,
        dual_channel: false,
        audio_start_from: 0,
        audio_end_at: null
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Transcription request failed:', response.status, errorText);
      throw new Error(`Transcription request failed: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json() as { id: string };
    return data.id;
  }

  private async waitForTranscription(transcriptId: string): Promise<string> {
    const maxAttempts = 360;
    const delay = 10000;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const response = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
        headers: { 'authorization': this.apiKey! }
      });
      if (!response.ok) throw new Error(`Status check failed: ${response.statusText}`);
      const data = await response.json() as { status: string; text?: string; error?: string };
      if (data.status === 'completed') return data.text || '';
      if (data.status === 'error') throw new Error(`Transcription error: ${data.error}`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    throw new Error('Timeout: Transcrição demorou mais do que o esperado');
  }

  private async waitForTranscriptionWithSpeakers(transcriptId: string): Promise<TranscriptionResult> {
    const maxAttempts = 360;
    const delay = 10000;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const response = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
        headers: { 'authorization': this.apiKey! }
      });
      if (!response.ok) throw new Error(`Status check failed: ${response.statusText}`);
      const data = await response.json() as {
        status: string;
        text?: string;
        error?: string;
        utterances?: Array<{ speaker: string; text?: string; start?: number; end?: number }>;
      };
      if (data.status === 'completed') {
        if (data.utterances && data.utterances.length > 0) {
            const processed = this.consolidateSpeakers(data.utterances);
          return {
            text: data.text || '',
            speakerText: processed.formattedText,
            numberOfSpeakers: processed.numberOfSpeakers,
            hasDiarization: true
          };
        }
        return { text: data.text || '', numberOfSpeakers: 1, hasDiarization: false };
      }
      if (data.status === 'error') throw new Error(`Transcription error: ${data.error}`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    throw new Error('Timeout: AssemblyAI demorou mais do que o esperado');
  }

    private consolidateSpeakers(utterances: Array<{ speaker: string; text?: string; start?: number; end?: number }>) {
      // Heurística: usar env (ASSEMBLYAI_SPEAKERS_EXPECTED / MAX_SPEAKERS) se definida;
      // caso contrário inferir número de clusters a partir dos dados
      const envMax = parseInt(process.env.ASSEMBLYAI_SPEAKERS_EXPECTED || process.env.MAX_SPEAKERS || '0', 10) || undefined;

      if (!Array.isArray(utterances) || utterances.length === 0) {
        return { formattedText: '', numberOfSpeakers: 0 };
      }

      // Calcular midpoints das utterances
      const items = utterances.map(u => {
        const start = typeof u.start === 'number' ? u.start : 0;
        const end = typeof u.end === 'number' ? u.end : start;
        const mid = (start + end) / 2;
        return { rawSpeaker: String(u.speaker || 'unknown'), mid, text: u.text || '' };
      });

      // Infer number of clusters:
      // - se envMax definido, usar esse valor (mas >=1)
      // - caso contrário: se unique speakers <= 2 -> use unique, se <=4 -> use unique, senão use 2 or 3 heurístico
      const uniqueOrig = Array.from(new Set(items.map(i => i.rawSpeaker)));
      let k = envMax && envMax > 0 ? envMax : (() => {
        if (uniqueOrig.length <= 2) return uniqueOrig.length;
        if (uniqueOrig.length <= 4) return Math.min(3, uniqueOrig.length);
        return 2; // priorizar agrupar em 2 quando não informado
      })();

      k = Math.max(1, Math.min(k, items.length));

      // Simple 1D k-means (centroids initialized uniformly across midpoints)
      const mids = items.map(i => i.mid);
      const min = Math.min(...mids);
      const max = Math.max(...mids);
      let centroids: number[] = [];
      if (k === 1) centroids = [(min + max) / 2];
      else {
        for (let i = 0; i < k; i++) centroids.push(min + (i / (k - 1 || 1)) * (max - min));
      }

      let assignments: number[] = new Array(items.length).fill(0);
      for (let iter = 0; iter < 20; iter++) {
        // assign
        for (let i = 0; i < items.length; i++) {
          let best = 0;
          let bestDist = Math.abs(items[i]!.mid - (centroids[0]! ?? items[i]!.mid));
          for (let c = 1; c < centroids.length; c++) {
            const d = Math.abs(items[i]!.mid - (centroids[c]! ?? items[i]!.mid));
            if (d < bestDist) { bestDist = d; best = c; }
          }
          assignments[i] = best;
        }
        // update
        const sums = new Array<number>(centroids.length).fill(0);
        const counts = new Array<number>(centroids.length).fill(0);
        for (let i = 0; i < items.length; i++) {
    const idx = assignments[i] ?? 0;
    sums[idx] = ((sums[idx] ?? 0) as number) + items[i]!.mid;
    counts[idx] = ((counts[idx] ?? 0) as number) + 1;
        }
        let changed = false;
        for (let c = 0; c < centroids.length; c++) {
          if ((counts[c] ?? 0) > 0) {
            const newC = (sums[c] ?? 0) / (counts[c] ?? 1);
            if (Math.abs(newC - (centroids[c] ?? 0)) > 1e-6) { changed = true; centroids[c] = newC; }
          }
        }
        if (!changed) break;
      }

      // Build mapping from original rawSpeaker -> most common cluster assigned for that speaker
      const votesPerSpeaker: Record<string, Record<number, number>> = {};
      for (let i = 0; i < items.length; i++) {
        const s = items[i]!.rawSpeaker;
        votesPerSpeaker[s] = votesPerSpeaker[s] || {};
        const ai = assignments[i] ?? 0;
        votesPerSpeaker[s][ai] = (votesPerSpeaker[s][ai] || 0) + 1;
      }

      const mapping: Record<string, number> = {};
      Object.keys(votesPerSpeaker).forEach(s => {
        const votes = votesPerSpeaker[s] || {} as Record<number, number>;
        const pickKey = Object.keys(votes).sort((a, b) => (votes[+b] ?? 0) - (votes[+a] ?? 0))[0];
        mapping[s] = (pickKey ? Number(pickKey) : 0) + 1; // cluster index to 1..k
      });

      // Produce formatted text grouped by mapped interlocutor index (1..k)
      let formatted = '';
      let current = 0;
      const realSpeakers = new Set<number>();
      for (let i = 0; i < items.length; i++) {
        const s = items[i]!.rawSpeaker;
        const mapped = mapping[s] || 1;
        realSpeakers.add(mapped);
        if (mapped !== current) {
          current = mapped;
          formatted += `\n\n**[Interlocutor ${mapped}]:** `;
        }
        formatted += items[i]!.text || '';
      }

      const normalized = this.normalizeTranscription(formatted.trim());
      return { formattedText: normalized, numberOfSpeakers: realSpeakers.size };
    }

  private normalizeTranscription(text: string): string {
    const lines = text.split('\n').filter(line => line.trim());
    let result = '';
    let currentSpeaker = '';
    let currentText = '';
    for (const line of lines) {
      const trimmedLine = line.trim();
      const speakerMatch = trimmedLine.match(/^\*?\*?\[Interlocutor (\d+)\]:\*?\*?\s*(.*)$/);
      if (speakerMatch) {
        const [, speakerNum, text] = speakerMatch;
        const newSpeaker = `**[Interlocutor ${speakerNum}]:**`;
        if (currentSpeaker && currentSpeaker !== newSpeaker) {
          result += `${currentSpeaker} ${currentText.trim()} \n\n`;
          currentText = '';
        }
        currentSpeaker = newSpeaker;
        currentText += ` ${text}`;
      } else if (trimmedLine && currentSpeaker) {
        currentText += ` ${trimmedLine}`;
      }
    }
    if (currentSpeaker && currentText.trim()) result += `${currentSpeaker} ${currentText.trim()}`;
    let cleanedResult = result.trim()
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .replace(/\*\*\[Interlocutor/g, '\n\n**[Interlocutor')
      .trim();
    if (cleanedResult.startsWith('\n\n')) cleanedResult = cleanedResult.substring(2);
    return cleanedResult;
  }
}

export function getTranscriptionService(): TranscriptionService {
  return new AssemblyAIService();
}
