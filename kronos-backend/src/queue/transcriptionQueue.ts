import { EventEmitter } from 'events';

export interface TranscriptionJobData {
  videoId: number;
  filePath: string;
  originalFilename: string;
  fileHash: string;
  priority?: number;
}

export interface ExtractionJobData {
  videoId: number;
  videoPath: string;
  fileHash: string;
  originalFilename: string;
}

export interface PreprocessingJobData {
  videoId: number;
  audioPath: string;
  fileHash: string;
  originalFilename: string;
}

interface Job<T> {
  id: string;
  data: T;
  priority: number;
  attempts: number;
  maxAttempts: number;
  status: 'waiting' | 'active' | 'completed' | 'failed';
  error?: Error;
  createdAt: Date;
  completedAt?: Date;
}

/**
 * Fila de processamento simplificada (in-memory)
 * Para produção, migrar para Bull + Redis
 */
class SimpleQueue<T> extends EventEmitter {
  private jobs: Job<T>[] = [];
  private activeJobs: Map<string, Job<T>> = new Map();
  private completedJobs: Job<T>[] = [];
  private failedJobs: Job<T>[] = [];
  private maxConcurrent = 1;
  private jobIdCounter = 0;
  
  constructor(
    public name: string,
    private processor?: (job: Job<T>) => Promise<void>
  ) {
    super();
    this.setMaxListeners(20);
  }

  /**
   * Adiciona job na fila
   */
  async add(data: T, options?: { priority?: number; attempts?: number }): Promise<Job<T>> {
    const job: Job<T> = {
      id: `${this.name}-${++this.jobIdCounter}-${Date.now()}`,
      data,
      priority: options?.priority || 1,
      attempts: 0,
      maxAttempts: options?.attempts || 3,
      status: 'waiting',
      createdAt: new Date()
    };

    this.jobs.push(job);
    this.jobs.sort((a, b) => b.priority - a.priority); // Ordenar por prioridade

    // Tenta disparar workers suficientes para processar até o limite de concorrência
    for (let i = 0; i < this.maxConcurrent; i++) {
      setImmediate(() => this.processNext());
    }

    return job;
  }

  /**
   * Define o processador de jobs
   */
  process(processor: (job: Job<T>) => Promise<void>): void {
    this.processor = processor;
  }

  /**
   * Processa próximo job da fila
   */
  private async processNext(): Promise<void> {
    // Não bloqueamos uma flag global: permitimos várias execuções paralelas
    if (this.activeJobs.size >= this.maxConcurrent) return;

    const job = this.jobs.shift();
    if (!job) return;

    job.status = 'active';
    this.activeJobs.set(job.id, job);

    // Processa sem bloquear a chamada atual (lança em paralelo)
    (async () => {
      try {
        if (!this.processor) {
          throw new Error('Processor não definido para a fila');
        }

        await this.processor!(job);

        job.status = 'completed';
        job.completedAt = new Date();
        this.completedJobs.push(job);
        this.activeJobs.delete(job.id);

        this.emit('completed', job);

      } catch (error) {
        job.attempts++;
        job.error = error as Error;

        if (job.attempts >= job.maxAttempts) {
          job.status = 'failed';
          this.failedJobs.push(job);
          this.activeJobs.delete(job.id);

          console.error(`❌ [${this.name}] Job ${job.id} falhou após ${job.attempts} tentativas:`, (error as Error).message);
          this.emit('failed', job, error);
        } else {
          job.status = 'waiting';
          this.jobs.unshift(job); // Colocar no início para tentar novamente
          this.activeJobs.delete(job.id);

          console.warn(`⚠️  [${this.name}] Job ${job.id} falhou (tentativa ${job.attempts}/${job.maxAttempts}), tentando novamente...`);
        }
      }

      // Após terminar, tentar iniciar outro job (preencher concorrência)
      setImmediate(() => this.processNext());
    })();
  }

  /**
   * Ajusta o máximo de jobs concorrentes
   */
  setMaxConcurrent(n: number): void {
    this.maxConcurrent = Math.max(1, Math.floor(n));
  }

  /**
   * Obtém estatísticas da fila
   */
  async getWaitingCount(): Promise<number> {
    return this.jobs.filter(j => j.status === 'waiting').length;
  }

  async getActiveCount(): Promise<number> {
    return this.activeJobs.size;
  }

  async getCompletedCount(): Promise<number> {
    return this.completedJobs.length;
  }

  async getFailedCount(): Promise<number> {
    return this.failedJobs.length;
  }

  /**
   * Limpa jobs completados antigos
   */
  cleanup(maxCompleted = 100, maxFailed = 500): void {
    if (this.completedJobs.length > maxCompleted) {
      this.completedJobs = this.completedJobs.slice(-maxCompleted);
    }
    if (this.failedJobs.length > maxFailed) {
      this.failedJobs = this.failedJobs.slice(-maxFailed);
    }
  }

  /**
   * Encerra a fila
   */
  async close(): Promise<void> {
    this.jobs = [];
    this.activeJobs.clear();
  }
}

/**
 * Fila para extração de áudio de vídeos
 */
export const audioExtractionQueue = new SimpleQueue<ExtractionJobData>('audio-extraction');

/**
 * Fila para pré-processamento de áudio
 */
export const audioPreprocessingQueue = new SimpleQueue<PreprocessingJobData>('audio-preprocessing');

/**
 * Fila para transcrição com AssemblyAI
 */
export const transcriptionQueue = new SimpleQueue<TranscriptionJobData>('transcription');

// Configurar concorrência via variáveis de ambiente (defaults razoáveis)
const parseEnv = (val?: string, fallback = 1) => {
  if (!val) return fallback;
  const n = parseInt(val, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const extractionConcurrency = parseEnv(process.env.QUEUE_EXTRACTION_CONCURRENCY || process.env.MAX_QUEUE_CONCURRENCY, 1);
const preprocessingConcurrency = parseEnv(process.env.QUEUE_PREPROCESSING_CONCURRENCY || process.env.MAX_QUEUE_CONCURRENCY, 1);
const transcriptionConcurrency = parseEnv(process.env.QUEUE_TRANSCRIPTION_CONCURRENCY || process.env.MAX_QUEUE_CONCURRENCY, 2);

audioExtractionQueue.setMaxConcurrent(extractionConcurrency);
audioPreprocessingQueue.setMaxConcurrent(preprocessingConcurrency);
transcriptionQueue.setMaxConcurrent(transcriptionConcurrency);

audioExtractionQueue.on('completed', (job: Job<ExtractionJobData>) => {
});

audioExtractionQueue.on('failed', (job: Job<ExtractionJobData>, err: Error) => {
  console.error(`❌ [Extraction Queue] Job ${job.id} failed:`, err.message);
});

audioPreprocessingQueue.on('completed', (job: Job<PreprocessingJobData>) => {
});

audioPreprocessingQueue.on('failed', (job: Job<PreprocessingJobData>, err: Error) => {
  console.error(`❌ [Preprocessing Queue] Job ${job.id} failed:`, err.message);
});

transcriptionQueue.on('completed', (job: Job<TranscriptionJobData>) => {
});

transcriptionQueue.on('failed', (job: Job<TranscriptionJobData>, err: Error) => {
  console.error(`❌ [Transcription Queue] Job ${job.id} failed:`, err.message);
});

process.on('SIGTERM', async () => {
  await audioExtractionQueue.close();
  await audioPreprocessingQueue.close();
  await transcriptionQueue.close();
});

setInterval(() => {
  audioExtractionQueue.cleanup();
  audioPreprocessingQueue.cleanup();
  transcriptionQueue.cleanup();
}, 60000); // A cada 1 minuto

/**
 * Adiciona job de transcrição completa
 */
export async function addTranscriptionJob(data: TranscriptionJobData) {
  const job = await transcriptionQueue.add(data, {
    priority: data.priority || 1,
    attempts: 3
  });
  
  return job;
}

/**
 * Adiciona job de extração de áudio
 */
export async function addExtractionJob(data: ExtractionJobData) {
  const job = await audioExtractionQueue.add(data, {
    priority: 2, // Alta prioridade
    attempts: 3
  });
  
  return job;
}

/**
 * Adiciona job de pré-processamento
 */
export async function addPreprocessingJob(data: PreprocessingJobData) {
  const job = await audioPreprocessingQueue.add(data, {
    priority: 1,
    attempts: 3
  });
  
  return job;
}

/**
 * Obtém estatísticas das filas
 */
export async function getQueueStats() {
  const [
    extractionWaiting,
    extractionActive,
    extractionCompleted,
    extractionFailed,
    preprocessingWaiting,
    preprocessingActive,
    preprocessingCompleted,
    preprocessingFailed,
    transcriptionWaiting,
    transcriptionActive,
    transcriptionCompleted,
    transcriptionFailed
  ] = await Promise.all([
    audioExtractionQueue.getWaitingCount(),
    audioExtractionQueue.getActiveCount(),
    audioExtractionQueue.getCompletedCount(),
    audioExtractionQueue.getFailedCount(),
    audioPreprocessingQueue.getWaitingCount(),
    audioPreprocessingQueue.getActiveCount(),
    audioPreprocessingQueue.getCompletedCount(),
    audioPreprocessingQueue.getFailedCount(),
    transcriptionQueue.getWaitingCount(),
    transcriptionQueue.getActiveCount(),
    transcriptionQueue.getCompletedCount(),
    transcriptionQueue.getFailedCount()
  ]);

  return {
    extraction: {
      waiting: extractionWaiting,
      active: extractionActive,
      completed: extractionCompleted,
      failed: extractionFailed
    },
    preprocessing: {
      waiting: preprocessingWaiting,
      active: preprocessingActive,
      completed: preprocessingCompleted,
      failed: preprocessingFailed
    },
    transcription: {
      waiting: transcriptionWaiting,
      active: transcriptionActive,
      completed: transcriptionCompleted,
      failed: transcriptionFailed
    }
  };
}

