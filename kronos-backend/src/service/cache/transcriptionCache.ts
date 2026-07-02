/**
 * Serviço de Cache de Transcrições
 * 
 * Este serviço é responsável por:
 * 1. Cachear resultados de transcrições por hash do arquivo
 * 2. Evitar reprocessamento de arquivos já transcritos
 * 3. Reduzir custos com APIs externas (AssemblyAI)
 * 4. Melhorar tempo de resposta para arquivos duplicados
 * 
 * IMPORTANTE: Usa cache em memória (Map) por padrão.
 * Para usar Redis, instale: npm install redis
 */

import * as crypto from 'crypto';

export interface CachedTranscription {
  hash: string;
  texto: string;
  textoComInterlocutores?: string;
  numeroInterlocutores?: number;
  temDiarizacao?: boolean;
  sumario?: string;
  dataProcessamento: Date;
  metadata: {
    formato: string;
    duracao?: number;
    tamanhoOriginal?: number;
    preprocessed: boolean;
  };
}

interface CacheEntry {
  data: CachedTranscription;
  expiresAt: number;
}

export class TranscriptionCacheService {
  
  private memoryCache: Map<string, CacheEntry> = new Map();
  private readonly CACHE_PREFIX = 'transcription:';
  private readonly DEFAULT_TTL = 30 * 24 * 60 * 60 * 1000; // 30 dias em ms
  private stats = {
    hits: 0,
    misses: 0,
    saves: 0,
    deletes: 0
  };

  constructor() {
    
    setInterval(() => this.cleanupExpired(), 60 * 60 * 1000);
  }

  /**
   * Verifica se o cache está disponível
   */
  public isAvailable(): boolean {
    return true; // Cache em memória sempre disponível
  }

  /**
   * Gera chave de cache baseada no hash do arquivo
   */
  private getCacheKey(fileHash: string): string {
    return `${this.CACHE_PREFIX}${fileHash}`;
  }

  /**
   * Busca transcrição em cache
   */
  async get(fileHash: string): Promise<CachedTranscription | null> {
    try {
      const key = this.getCacheKey(fileHash);
      const entry = this.memoryCache.get(key);

      if (!entry) {
        this.stats.misses++;
        return null;
      }

      if (Date.now() > entry.expiresAt) {
        this.memoryCache.delete(key);
        this.stats.misses++;
        return null;
      }

      this.stats.hits++;
      
      entry.expiresAt = Date.now() + this.DEFAULT_TTL;

      return entry.data;

    } catch (error) {
      console.error('❌ Erro ao buscar cache:', error);
      return null;
    }
  }

  /**
   * Salva transcrição em cache
   */
  async set(fileHash: string, transcription: CachedTranscription, ttl?: number): Promise<boolean> {
    try {
      const key = this.getCacheKey(fileHash);
      const cacheTTL = ttl || this.DEFAULT_TTL;

      const entry: CacheEntry = {
        data: transcription,
        expiresAt: Date.now() + cacheTTL
      };

      this.memoryCache.set(key, entry);
      this.stats.saves++;


      return true;

    } catch (error) {
      console.error('❌ Erro ao salvar cache:', error);
      return false;
    }
  }

  /**
   * Remove transcrição do cache
   */
  async delete(fileHash: string): Promise<boolean> {
    try {
      const key = this.getCacheKey(fileHash);
      const result = this.memoryCache.delete(key);

      if (result) {
        this.stats.deletes++;
        return true;
      }

      return false;

    } catch (error) {
      console.error('❌ Erro ao deletar cache:', error);
      return false;
    }
  }

  /**
   * Verifica se hash existe no cache
   */
  async exists(fileHash: string): Promise<boolean> {
    try {
      const key = this.getCacheKey(fileHash);
      const entry = this.memoryCache.get(key);
      
      if (!entry) {
        return false;
      }

      if (Date.now() > entry.expiresAt) {
        this.memoryCache.delete(key);
        return false;
      }

      return true;

    } catch (error) {
      console.error('❌ Erro ao verificar existência em cache:', error);
      return false;
    }
  }

  /**
   * Obtém estatísticas do cache
   */
  async getStats(): Promise<{
    totalKeys: number;
    cacheHits: number;
    cacheMisses: number;
    cacheSaves: number;
    cacheDeletes: number;
    hitRate: number;
    memoryUsed: string;
    isAvailable: boolean;
  }> {
    try {
      let activeKeys = 0;
      const now = Date.now();
      
      for (const [key, entry] of this.memoryCache.entries()) {
        if (now <= entry.expiresAt) {
          activeKeys++;
        }
      }

      const totalRequests = this.stats.hits + this.stats.misses;
      const hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;

      const memoryBytes = this.memoryCache.size * 50000; // ~50KB por entrada (estimativa)
      const memoryMB = (memoryBytes / 1024 / 1024).toFixed(2);

      return {
        totalKeys: activeKeys,
        cacheHits: this.stats.hits,
        cacheMisses: this.stats.misses,
        cacheSaves: this.stats.saves,
        cacheDeletes: this.stats.deletes,
        hitRate: parseFloat(hitRate.toFixed(2)),
        memoryUsed: `${memoryMB} MB`,
        isAvailable: true
      };

    } catch (error) {
      console.error('❌ Erro ao obter estatísticas:', error);
      return {
        totalKeys: 0,
        cacheHits: 0,
        cacheMisses: 0,
        cacheSaves: 0,
        cacheDeletes: 0,
        hitRate: 0,
        memoryUsed: '0 MB',
        isAvailable: false
      };
    }
  }

  /**
   * Limpa todo o cache de transcrições
   */
  async clearAll(): Promise<number> {
    try {
      const count = this.memoryCache.size;
      this.memoryCache.clear();
      
      this.stats = {
        hits: 0,
        misses: 0,
        saves: 0,
        deletes: 0
      };

      
      return count;

    } catch (error) {
      console.error('❌ Erro ao limpar cache:', error);
      return 0;
    }
  }

  /**
   * Limpa transcrições antigas (baseado em TTL)
   */
  async cleanupExpired(): Promise<number> {
    try {
      let cleaned = 0;
      const now = Date.now();

      for (const [key, entry] of this.memoryCache.entries()) {
        if (now > entry.expiresAt) {
          this.memoryCache.delete(key);
          cleaned++;
        }
      }

      if (cleaned > 0) {
      }

      return cleaned;

    } catch (error) {
      console.error('❌ Erro ao limpar cache expirado:', error);
      return 0;
    }
  }

  /**
   * Obtém TTL restante de uma transcrição em cache (em segundos)
   */
  async getTTL(fileHash: string): Promise<number> {
    try {
      const key = this.getCacheKey(fileHash);
      const entry = this.memoryCache.get(key);

      if (!entry) {
        return -2; // Chave não existe
      }

      const ttlMs = entry.expiresAt - Date.now();
      
      if (ttlMs <= 0) {
        this.memoryCache.delete(key);
        return -2; // Expirado
      }

      return Math.floor(ttlMs / 1000); // Retornar em segundos

    } catch (error) {
      console.error('❌ Erro ao obter TTL:', error);
      return -1;
    }
  }

  /**
   * Obtém tamanho atual do cache
   */
  getSize(): number {
    return this.memoryCache.size;
  }

  /**
   * Reseta estatísticas
   */
  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      saves: 0,
      deletes: 0
    };
  }
}

export const transcriptionCache = new TranscriptionCacheService();
