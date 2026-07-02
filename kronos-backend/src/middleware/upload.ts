import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import logger from '../config/logger';

// Tamanhos máximos permitidos (sincronizados com fileValidation.ts)
const MAX_VIDEO_SIZE = 4 * 1024 * 1024 * 1024; // 4GB
const MAX_AUDIO_SIZE = 2 * 1024 * 1024 * 1024; // 2GB

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
  const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (_req, file, cb) {
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname);
    const filename = 'media_' + uniqueSuffix + ext;
    
    logger.info(`📁 Criando arquivo: ${filename} (original: ${file.originalname})`);
    cb(null, filename);
  }
});

// Configuração do Multer com streaming e limites apropriados
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: MAX_VIDEO_SIZE, // Limite máximo (vídeos são maiores)
    files: 1 // Apenas 1 arquivo por vez
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeType = file.mimetype.toLowerCase();
    
    // Formatos de vídeo aceitos
    const videoFormats = ['.mp4', '.avi', '.mov', '.mkv', '.flv', '.wmv', '.webm'];
    // Formatos de áudio aceitos
    const audioFormats = ['.mp3', '.wav', '.aac', '.flac', '.ogg', '.m4a', '.wma'];
    
    const videoMimes = ['video/mp4', 'video/x-msvideo', 'video/quicktime', 'video/x-matroska', 
                        'video/x-flv', 'video/x-ms-wmv', 'video/webm'];
    const audioMimes = ['audio/mpeg', 'audio/wav', 'audio/aac', 'audio/flac', 
                        'audio/ogg', 'audio/mp4', 'audio/x-ms-wma'];
    
    const isVideo = videoFormats.includes(ext) || videoMimes.includes(mimeType);
    const isAudio = audioFormats.includes(ext) || audioMimes.includes(mimeType);
    
    if (isVideo || isAudio) {
      logger.info(`✅ Arquivo aceito: ${file.originalname} (${mimeType})`);
      cb(null, true);
    } else {
      logger.warn(`❌ Formato rejeitado: ${file.originalname} (${mimeType})`);
      cb(new Error(`Formato não suportado: ${ext}. Use vídeo (${videoFormats.join(', ')}) ou áudio (${audioFormats.join(', ')})`));
    }
  }
});

export default upload;

// Exports adicionais para compatibilidade
export const uploadMiddleware = upload;
export const videoUpload = upload;
export const audioUpload = upload;
