/**
 * Serviço de Pré-processamento de Áudio
 * 
 * Este serviço é responsável por:
 * 1. Padronizar formato de áudio para transcrição (WAV/PCM 16-bit, mono, 16kHz)
 * 2. Aplicar filtros de melhoria de qualidade:
 *    - Remoção de ruído (denoise)
 *    - Normalização de volume
 *    - Filtros passa-alta/passa-baixa
 * 3. Garantir consistência entre diferentes formatos de entrada
 */

import * as path from 'path';
import * as fs from 'fs';
import { spawn } from 'child_process';

export interface AudioPreprocessingOptions {
  outputFormat?: 'wav' | 'mp3';
  sampleRate?: 16000 | 22050 | 44100 | 48000; // AssemblyAI suporta 8kHz-48kHz
  channels?: 1 | 2; // mono ou estéreo
  bitDepth?: 16 | 24 | 32;
  
  enableDenoise?: boolean;
  enableNormalization?: boolean;
  enableHighPassFilter?: boolean;
  enableLowPassFilter?: boolean;
  
  highPassFrequency?: number; // Hz (padrão: 200Hz - remove ruídos graves)
  lowPassFrequency?: number;  // Hz (padrão: 3000Hz - remove ruídos agudos)
}

export interface AudioMetadata {
  duration: number;
  sampleRate: number;
  channels: number;
  bitrate: number;
  codec: string;
  format: string;
}

export class AudioPreprocessingService {
  
  private readonly OPTIMAL_SETTINGS: AudioPreprocessingOptions = {
    outputFormat: 'mp3',
    sampleRate: 16000,      // 16kHz - ótimo para voz humana
    channels: 1,            // Mono - reduz tamanho e melhora precisão
    bitDepth: 16,           // PCM 16-bit - padrão da indústria
    enableDenoise: true,
    enableNormalization: true,
    enableHighPassFilter: true,
    enableLowPassFilter: true,
    highPassFrequency: 200, // Remove ruídos graves (< 200Hz)
    lowPassFrequency: 3000  // Remove ruídos agudos (> 3kHz) - voz humana está entre 200Hz-3kHz
  };

  /**
   * Processa áudio aplicando todos os filtros e padronizações
   */
  async preprocessAudio(
    inputPath: string,
    outputPath?: string,
    options?: AudioPreprocessingOptions
  ): Promise<string> {

    const settings = { ...this.OPTIMAL_SETTINGS, ...options };

    const finalOutputPath = outputPath || this.generateOutputPath(inputPath, settings);

    const metadata = await this.getAudioMetadata(inputPath);

    const filters = this.buildFFmpegFilters(settings);

    await this.executeFFmpeg(inputPath, finalOutputPath, settings, filters);

    const processedMetadata = await this.getAudioMetadata(finalOutputPath);

    return finalOutputPath;
  }

  /**
   * Obtém metadados do áudio usando FFprobe
   */
  private async getAudioMetadata(filePath: string): Promise<AudioMetadata> {
    return new Promise((resolve, reject) => {
      const ffprobe = spawn('ffprobe', [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_format',
        '-show_streams',
        filePath
      ]);

      let stdout = '';
      let stderr = '';

      ffprobe.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      ffprobe.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      ffprobe.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`FFprobe failed: ${stderr}`));
          return;
        }

        try {
          const data = JSON.parse(stdout);
          const audioStream = data.streams.find((s: any) => s.codec_type === 'audio');

          if (!audioStream) {
            reject(new Error('Nenhum stream de áudio encontrado'));
            return;
          }

          resolve({
            duration: parseFloat(data.format.duration || 0),
            sampleRate: parseInt(audioStream.sample_rate || 0),
            channels: parseInt(audioStream.channels || 0),
            bitrate: parseInt(data.format.bit_rate || 0),
            codec: audioStream.codec_name || 'unknown',
            format: data.format.format_name || 'unknown'
          });
        } catch (error) {
          reject(new Error(`Erro ao parsear metadados: ${error}`));
        }
      });
    });
  }

  /**
   * Constrói lista de filtros FFmpeg baseado nas opções
   */
  private buildFFmpegFilters(options: AudioPreprocessingOptions): string[] {
    const filters: string[] = [];

    if (options.channels === 1) {
      filters.push('pan=mono|c0=0.5*c0+0.5*c1');
    }

    if (options.enableHighPassFilter && options.highPassFrequency) {
      filters.push(`highpass=f=${options.highPassFrequency}`);
    }

    if (options.enableLowPassFilter && options.lowPassFrequency) {
      filters.push(`lowpass=f=${options.lowPassFrequency}`);
    }

    if (options.enableDenoise) {
      filters.push('afftdn=nf=-25:nt=w');
    }

    if (options.enableNormalization) {
      filters.push('dynaudnorm=f=75:g=25:p=0.95');
    }

    return filters;
  }

  /**
   * Executa FFmpeg com os filtros e configurações
   */
  private async executeFFmpeg(
    inputPath: string,
    outputPath: string,
    options: AudioPreprocessingOptions,
    filters: string[]
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const args = [
        '-i', inputPath,
        '-vn', // Remove vídeo se houver
      ];

      if (filters.length > 0) {
        args.push('-af', filters.join(','));
      }

      args.push(
        '-ar', options.sampleRate!.toString(), // Taxa de amostragem
        '-ac', options.channels!.toString(),   // Número de canais
        '-y' // Sobrescrever arquivo existente
      );

      if (options.outputFormat === 'wav') {
        args.push(
          '-acodec', 'pcm_s16le', // PCM 16-bit little-endian
          '-f', 'wav'
        );
      } else if (options.outputFormat === 'mp3') {
        args.push(
          '-acodec', 'libmp3lame',
          '-b:a', '128k' // Bitrate de 128kbps
        );
      }

      args.push(outputPath);


      const ffmpeg = spawn('ffmpeg', args);

      let stderr = '';

      ffmpeg.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      ffmpeg.on('close', (code) => {
        if (code !== 0) {
          console.error('❌ Erro no FFmpeg:', stderr);
          reject(new Error(`FFmpeg failed with code ${code}`));
          return;
        }

        resolve();
      });
    });
  }

  /**
   * Gera caminho de saída baseado no input e opções
   */
  private generateOutputPath(inputPath: string, options: AudioPreprocessingOptions): string {
    const dir = path.dirname(inputPath);
    const basename = path.basename(inputPath, path.extname(inputPath));
    const extension = options.outputFormat || 'wav';
    return path.join(dir, `${basename}_processed.${extension}`);
  }

  /**
   * Obtém tamanho do arquivo formatado
   */
  private getFileSize(filePath: string): string {
    const stats = fs.statSync(filePath);
    const bytes = stats.size;
    
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  /**
   * Valida se o áudio está no formato ideal para transcrição
   */
  async validateAudioFormat(filePath: string): Promise<{
    isOptimal: boolean;
    issues: string[];
    recommendations: string[];
  }> {
    const metadata = await this.getAudioMetadata(filePath);
    const issues: string[] = [];
    const recommendations: string[] = [];

    if (metadata.sampleRate < 8000 || metadata.sampleRate > 48000) {
      issues.push(`Taxa de amostragem fora do range suportado: ${metadata.sampleRate}Hz`);
      recommendations.push('Converter para 16kHz para melhor precisão');
    } else if (metadata.sampleRate !== 16000) {
      recommendations.push('Recomendado converter para 16kHz (ótimo para voz)');
    }

    if (metadata.channels > 2) {
      issues.push(`Muitos canais: ${metadata.channels}`);
      recommendations.push('Converter para mono (1 canal)');
    } else if (metadata.channels === 2) {
      recommendations.push('Recomendado converter para mono para melhor precisão');
    }

    if (metadata.codec !== 'pcm_s16le' && metadata.format !== 'wav') {
      recommendations.push('Recomendado converter para WAV PCM 16-bit');
    }

    return {
      isOptimal: issues.length === 0 && recommendations.length === 0,
      issues,
      recommendations
    };
  }

  /**
   * Aplica preset rápido de processamento
   */
  async quickProcess(inputPath: string, outputPath?: string): Promise<string> {
    return this.preprocessAudio(inputPath, outputPath, this.OPTIMAL_SETTINGS);
  }

  /**
   * Obtém duração do áudio em segundos
   */
  async getAudioDuration(filePath: string): Promise<number> {
    const metadata = await this.getAudioMetadata(filePath);
    return metadata.duration;
  }

  /**
   * Aplica preset para áudio com muito ruído
   */
  async aggressiveDenoise(inputPath: string, outputPath?: string): Promise<string> {
    return this.preprocessAudio(inputPath, outputPath, {
      ...this.OPTIMAL_SETTINGS,
      enableDenoise: true,
      highPassFrequency: 300,  // Mais agressivo
      lowPassFrequency: 2800   // Mais restritivo
    });
  }

  /**
   * Aplica preset para qualidade máxima
   */
  async highQualityProcess(inputPath: string, outputPath?: string): Promise<string> {
    return this.preprocessAudio(inputPath, outputPath, {
      outputFormat: 'wav',
      sampleRate: 48000,  // Máxima qualidade
      channels: 1,
      bitDepth: 24,       // 24-bit para máxima fidelidade
      enableDenoise: true,
      enableNormalization: true,
      enableHighPassFilter: true,
      enableLowPassFilter: false, // Não limitar frequências altas
      highPassFrequency: 100
    });
  }
}

export const audioPreprocessingService = new AudioPreprocessingService();
