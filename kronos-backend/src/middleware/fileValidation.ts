import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import logger from '../config/logger';

// Tamanhos máximos permitidos (em bytes)
const MAX_VIDEO_SIZE = 4 * 1024 * 1024 * 1024; // 4 GB
const MAX_AUDIO_SIZE = 2 * 1024 * 1024 * 1024; // 2 GB

// Formatos suportados
const SUPPORTED_VIDEO_FORMATS = ['mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv'];
const SUPPORTED_AUDIO_FORMATS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'wma'];
const ALL_SUPPORTED_FORMATS = [...SUPPORTED_VIDEO_FORMATS, ...SUPPORTED_AUDIO_FORMATS];

// Função para verificar se é vídeo ou áudio
const isVideoFile = (filename: string): boolean => {
  const ext = path.extname(filename).toLowerCase().slice(1);
  return SUPPORTED_VIDEO_FORMATS.includes(ext);
};

// Validar tamanho do arquivo
export const validateFileSize = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.file) {
    res.status(400).json({
      success: false,
      message: 'Nenhum arquivo foi enviado',
    });
    return;
  }

  const file = req.file;
  const filename = file.originalname;
  const fileSize = file.size;
  const isVideo = isVideoFile(filename);

  const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_AUDIO_SIZE;
  const fileType = isVideo ? 'vídeo' : 'áudio';
  const maxSizeMB = Math.floor(maxSize / (1024 * 1024));

  if (fileSize > maxSize) {
    logger.warn(`Arquivo muito grande rejeitado: ${filename} (${(fileSize / (1024 * 1024)).toFixed(2)} MB)`);
    
    res.status(413).json({
      success: false,
      message: `Arquivo ${fileType} muito grande. Tamanho máximo permitido: ${maxSizeMB} MB`,
      data: {
        fileSize: `${(fileSize / (1024 * 1024)).toFixed(2)} MB`,
        maxSize: `${maxSizeMB} MB`,
        fileType,
      },
    });
    return;
  }

  logger.info(`Arquivo validado: ${filename} (${(fileSize / (1024 * 1024)).toFixed(2)} MB)`);
  next();
};

// Validar formato do arquivo
export const validateFileFormat = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.file) {
    res.status(400).json({
      success: false,
      message: 'Nenhum arquivo foi enviado',
    });
    return;
  }

  const file = req.file;
  const filename = file.originalname.toLowerCase();
  const ext = path.extname(filename).slice(1);

  if (!ALL_SUPPORTED_FORMATS.includes(ext)) {
    logger.warn(`Formato de arquivo não suportado: ${filename}`);
    
    res.status(415).json({
      success: false,
      message: 'Formato de arquivo não suportado',
      data: {
        receivedFormat: ext.toUpperCase(),
        supportedVideoFormats: SUPPORTED_VIDEO_FORMATS.map(f => f.toUpperCase()),
        supportedAudioFormats: SUPPORTED_AUDIO_FORMATS.map(f => f.toUpperCase()),
      },
    });
    return;
  }

  next();
};

// Configuração do Multer com validação
export const uploadConfig = multer({
  dest: path.join(process.cwd(), 'uploads'),
  limits: {
    fileSize: MAX_VIDEO_SIZE, // Usar o maior tamanho como limite
    files: 1, // Apenas um arquivo por vez
  },
  fileFilter: (req, file, cb) => {
    const filename = file.originalname.toLowerCase();
    const ext = path.extname(filename).slice(1);
    
    if (ALL_SUPPORTED_FORMATS.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de arquivo não suportado'));
    }
  },
});

export default {
  validateFileSize,
  validateFileFormat,
  uploadConfig,
  MAX_VIDEO_SIZE,
  MAX_AUDIO_SIZE,
};
