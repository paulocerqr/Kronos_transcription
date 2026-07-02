import rateLimit from 'express-rate-limit';
import logger from './logger';

// Rate limiter geral - 100 requisições por 15 minutos
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Máximo de 100 requisições
  message: {
    success: false,
    message: 'Muitas requisições deste IP. Por favor, tente novamente em 15 minutos.',
  },
  standardHeaders: true, // Retornar info de rate limit nos headers `RateLimit-*`
  legacyHeaders: false, // Desabilitar headers `X-RateLimit-*`
  handler: (req, res) => {
    logger.warn(`Rate limit excedido para IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: 'Muitas requisições. Por favor, tente novamente em 15 minutos.',
      retryAfter: '15 minutos',
    });
  },
});

// Rate limiter para upload - 10 uploads por hora
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // Máximo de 10 uploads
  message: {
    success: false,
    message: 'Limite de uploads excedido. Máximo de 10 uploads por hora.',
  },
  skipSuccessfulRequests: false,
  handler: (req, res) => {
    logger.warn(`Upload rate limit excedido para IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: 'Limite de uploads excedido. Máximo de 10 uploads por hora.',
      retryAfter: '1 hora',
    });
  },
});

// Rate limiter para verificação de hash - 50 por minuto
export const hashCheckLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 50,
  message: {
    success: false,
    message: 'Muitas verificações de hash. Tente novamente em 1 minuto.',
  },
  handler: (req, res) => {
    logger.warn(`Hash check rate limit excedido para IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: 'Muitas verificações de hash. Tente novamente em 1 minuto.',
    });
  },
});

// Rate limiter para download de PDF - 20 por hora
export const downloadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 20,
  message: {
    success: false,
    message: 'Limite de downloads excedido. Máximo de 20 downloads por hora.',
  },
  handler: (req, res) => {
    logger.warn(`Download rate limit excedido para IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: 'Limite de downloads excedido. Máximo de 20 downloads por hora.',
    });
  },
});

export default {
  generalLimiter,
  uploadLimiter,
  hashCheckLimiter,
  downloadLimiter,
};
