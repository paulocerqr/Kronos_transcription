import { Request, Response } from 'express';
import { getQueueStats } from '../../queue/transcriptionQueue';
import { transcriptionCache } from '../../service/cache/transcriptionCache';

export class QueueController {
  
  /**
   * Obtém estatísticas das filas de processamento
   */
  public async getStats(req: Request, res: Response): Promise<void> {
    try {
      const queueStats = await getQueueStats();
      const cacheStats = await transcriptionCache.getStats();
      
      res.status(200).json({
        success: true,
        message: 'Estatísticas obtidas com sucesso',
        data: {
          queues: queueStats,
          cache: cacheStats,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Erro ao obter estatísticas:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao obter estatísticas',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Retorna overview do sistema
   */
  public async getOverview(req: Request, res: Response): Promise<void> {
    try {
      const queueStats = await getQueueStats();
      const cacheStats = await transcriptionCache.getStats();
      
      const totalQueuedJobs = 
        queueStats.extraction.waiting +
        queueStats.preprocessing.waiting +
        queueStats.transcription.waiting;
      
      const totalActiveJobs =
        queueStats.extraction.active +
        queueStats.preprocessing.active +
        queueStats.transcription.active;
      
      const totalCompletedJobs =
        queueStats.extraction.completed +
        queueStats.preprocessing.completed +
        queueStats.transcription.completed;
      
      const totalFailedJobs =
        queueStats.extraction.failed +
        queueStats.preprocessing.failed +
        queueStats.transcription.failed;
      
      res.status(200).json({
        success: true,
        message: 'Overview do sistema',
        data: {
          summary: {
            queued: totalQueuedJobs,
            processing: totalActiveJobs,
            completed: totalCompletedJobs,
            failed: totalFailedJobs
          },
          cache: {
            totalKeys: cacheStats.totalKeys,
            hitRate: cacheStats.hitRate,
            hits: cacheStats.cacheHits,
            misses: cacheStats.cacheMisses,
            memoryUsed: cacheStats.memoryUsed
          },
          queues: queueStats,
          health: {
            status: cacheStats.isAvailable ? 'healthy' : 'degraded',
            cacheAvailable: cacheStats.isAvailable,
            workersRunning: totalActiveJobs > 0 || totalQueuedJobs === 0
          },
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Erro ao obter overview:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao obter overview do sistema',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }
}
