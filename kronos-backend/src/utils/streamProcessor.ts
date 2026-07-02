import * as fs from 'fs';
import * as crypto from 'crypto';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

/**
 * Calcula hash de arquivo usando stream (otimizado para arquivos grandes)
 */
export async function calculateFileHashStream(filePath: string, algorithm = 'sha256'): Promise<string> {
  const hash = crypto.createHash(algorithm);
  const input = fs.createReadStream(filePath);
  
  return new Promise((resolve, reject) => {
    input.on('data', (chunk) => {
      hash.update(chunk);
    });
    
    input.on('end', () => {
      resolve(hash.digest('hex'));
    });
    
    input.on('error', reject);
  });
}

/**
 * Copia arquivo usando stream (reduz uso de memória)
 */
export async function copyFileStream(source: string, destination: string): Promise<void> {
  const input = fs.createReadStream(source);
  const output = fs.createWriteStream(destination);
  
  await pipeline(input, output);
}

/**
 * Lê arquivo em chunks para processar grandes arquivos sem carregar tudo na memória
 */
export async function* readFileInChunks(
  filePath: string,
  chunkSize = 64 * 1024 // 64KB chunks por padrão
): AsyncGenerator<Buffer> {
  const stream = fs.createReadStream(filePath, { highWaterMark: chunkSize });
  
  for await (const chunk of stream) {
    yield chunk as Buffer;
  }
}

/**
 * Processa arquivo em chunks com função de transformação
 */
export async function processFileStream(
  inputPath: string,
  outputPath: string,
  transform: (chunk: Buffer) => Buffer
): Promise<void> {
  const input = fs.createReadStream(inputPath);
  const output = fs.createWriteStream(outputPath);
  
  const transformStream = new Transform({
    transform(chunk, encoding, callback) {
      try {
        const transformed = transform(chunk);
        callback(null, transformed);
      } catch (error) {
        callback(error as Error);
      }
    }
  });
  
  await pipeline(input, transformStream, output);
}

/**
 * Obtém tamanho de arquivo sem carregá-lo na memória
 */
export function getFileSize(filePath: string): number {
  const stats = fs.statSync(filePath);
  return stats.size;
}

/**
 * Formata tamanho de arquivo para leitura humana
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(2)} ${units[unitIndex]}`;
}

/**
 * Verifica se arquivo existe e é legível
 */
export function isFileReadable(filePath: string): boolean {
  try {
    fs.accessSync(filePath, fs.constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Deleta arquivo de forma segura (ignora se não existir)
 */
export async function deleteFileSafe(filePath: string): Promise<boolean> {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.warn(`⚠️  Erro ao deletar arquivo ${filePath}:`, (error as Error).message);
    return false;
  }
}

/**
 * Deleta múltiplos arquivos de forma segura
 */
export async function deleteFilesSafe(...filePaths: string[]): Promise<number> {
  let deleted = 0;
  
  for (const filePath of filePaths) {
    if (await deleteFileSafe(filePath)) {
      deleted++;
    }
  }
  
  return deleted;
}

/**
 * Cria diretório se não existir (recursivo)
 */
export function ensureDirectoryExists(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Valida extensão de arquivo
 */
export function validateFileExtension(
  filename: string,
  allowedExtensions: string[]
): { valid: boolean; extension: string } {
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  const valid = allowedExtensions.includes(extension);
  
  return { valid, extension };
}

/**
 * Gera nome de arquivo único com timestamp
 */
export function generateUniqueFilename(originalFilename: string, prefix = ''): string {
  const extension = originalFilename.split('.').pop();
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  
  return `${prefix}${timestamp}_${random}.${extension}`;
}

/**
 * Stream helper para monitorar progresso de upload/download
 */
export class ProgressStream extends Transform {
  private transferred = 0;
  
  constructor(
    private totalSize: number,
    private onProgress?: (percentage: number, transferred: number, total: number) => void
  ) {
    super();
  }
  
  _transform(chunk: Buffer, encoding: string, callback: Function): void {
    this.transferred += chunk.length;
    const percentage = (this.transferred / this.totalSize) * 100;
    
    if (this.onProgress) {
      this.onProgress(percentage, this.transferred, this.totalSize);
    }
    
    callback(null, chunk);
  }
}

/**
 * Copia arquivo com monitoramento de progresso
 */
export async function copyFileWithProgress(
  source: string,
  destination: string,
  onProgress?: (percentage: number, transferred: number, total: number) => void
): Promise<void> {
  const totalSize = getFileSize(source);
  const input = fs.createReadStream(source);
  const output = fs.createWriteStream(destination);
  const progress = new ProgressStream(totalSize, onProgress);
  
  await pipeline(input, progress, output);
}

/**
 * Calcula MD5 de arquivo (mais rápido que SHA256 para verificação de integridade)
 */
export async function calculateMD5(filePath: string): Promise<string> {
  return calculateFileHashStream(filePath, 'md5');
}

/**
 * Verifica integridade de arquivo comparando hash
 */
export async function verifyFileIntegrity(
  filePath: string,
  expectedHash: string,
  algorithm = 'sha256'
): Promise<boolean> {
  const actualHash = await calculateFileHashStream(filePath, algorithm);
  return actualHash === expectedHash;
}

