import express from 'express';
import { createServer } from 'http';
import dotenv from 'dotenv';
import morgan from 'morgan';
import path from 'path';
import router from './router';
import { initializeDatabase } from './config/typeorm';
import { progressService } from './service/websocket/progressService';
import { applySecurity } from './config/security';
import { generalLimiter } from './config/rateLimiter';
import logger, { morganStream } from './config/logger';
import { 
  DevToolsProtection, 
  logSuspiciousActivity, 
  preventTimingAttacks,
  blockAutomatedTools 
} from './middleware/devToolsProtection';

import './workers/transcriptionWorker';

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 3001;
const REQUEST_TIMEOUT = 4 * 60 * 60 * 1000; // 4 horas para arquivos grandes

// ===== SEGURANÇA =====
applySecurity(app);

// ===== PROTEÇÃO CONTRA DEVTOOLS =====
app.use(blockAutomatedTools); // Bloqueia Postman, cURL, etc em produção
app.use(DevToolsProtection.protect.bind(DevToolsProtection)); // Proteção geral
app.use(DevToolsProtection.addSecurityHeaders.bind(DevToolsProtection)); // Headers de segurança
app.use(logSuspiciousActivity); // Log de atividades suspeitas
app.use(preventTimingAttacks); // Previne timing attacks

// ===== LOGS HTTP =====
app.use(morgan('combined', { stream: morganStream }));

// ===== PARSING =====
app.use(express.json({ limit: '50mb' })); // Apenas para dados JSON
app.use(express.urlencoded({ extended: true, limit: '50mb' })); // Apenas para form data

// ===== RATE LIMITING =====
app.use(generalLimiter);

// ===== STATIC FILES (uploads) =====
// Middleware CORS específico para uploads (áudio/vídeo)
const setUploadHeaders = (req: any, res: any, next: any) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Accept-Ranges', 'bytes');
  next();
};

app.use('/uploads', setUploadHeaders);
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Expose the same static folder under /api/uploads so Traefik's PathPrefix('/api') routes to it
app.use('/api/uploads', setUploadHeaders);
app.use('/api/uploads', express.static(path.join(process.cwd(), 'uploads')));

// ===== ROTAS =====
// ===== ROTAS =====
app.use('/', router);

// ===== ERROR HANDLING =====
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Erro não tratado:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });
  
  res.status(500).json({ 
    success: false,
    message: 'Erro interno do servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ===== 404 HANDLER =====
app.use('*', (req, res) => {
  logger.warn(`Rota não encontrada: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ 
    success: false,
    message: 'Rota não encontrada' 
  });
});

const startServer = async () => {
  try {
    logger.info('Iniciando servidor Kronos...');
    
    try {
      await initializeDatabase();
      logger.info('✅ Banco de dados conectado com sucesso');
    } catch (dbError) {
      logger.warn('⚠️ Banco de dados indisponível, continuando mesmo assim');
    }
    
    const httpServer = createServer(app);
    
    progressService.initialize(httpServer);
    logger.info('✅ WebSocket inicializado');
    
    httpServer.listen(PORT, () => {
      logger.info(`✅ Servidor rodando na porta ${PORT}`);
      logger.info(`🔌 WebSocket habilitado para progresso em tempo real`);
      logger.info(`📝 Logs sendo salvos em: /kronos-backend/logs/`);
      logger.info(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
    });
    
    httpServer.timeout = REQUEST_TIMEOUT;
    httpServer.keepAliveTimeout = REQUEST_TIMEOUT;
    httpServer.headersTimeout = REQUEST_TIMEOUT + 1000;
    
  } catch (error) {
    logger.error('❌ Falha ao iniciar servidor:', error);
    process.exit(1);
  }
};

startServer();
