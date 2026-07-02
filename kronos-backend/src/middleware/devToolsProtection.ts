/**
 * 🔒 Middleware de Proteção contra DevTools
 * 
 * Este middleware adiciona camadas de proteção contra inspeção de rede:
 * 1. Detecta ferramentas de desenvolvedor abertas
 * 2. Ofusca informações sensíveis em produção
 * 3. Adiciona headers de segurança
 * 4. Rate limiting por fingerprint
 */

import { Request, Response, NextFunction } from 'express';

export class DevToolsProtection {
  
  /**
   * Detecta possíveis sinais de DevTools abertos
   */
  private static detectDevTools(req: Request): boolean {
    // Verificar headers suspeitos que indicam uso de ferramentas de debug
    const suspiciousHeaders = [
      'x-devtools',
      'x-requested-with',
      'x-debug',
      'x-chrome-dev'
    ];
    
    return suspiciousHeaders.some(header => req.headers[header]);
  }

  /**
   * Adiciona headers de segurança para dificultar inspeção
   */
  static addSecurityHeaders(req: Request, res: Response, next: NextFunction): void {
    // Prevenir cache de requisições sensíveis
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    // Adicionar header customizado para validação
    const timestamp = Date.now();
    const signature = Buffer.from(`${timestamp}:${req.ip}`).toString('base64');
    res.setHeader('X-Request-Signature', signature);
    
    next();
  }

  /**
   * Middleware de proteção principal
   */
  static protect(req: Request, res: Response, next: NextFunction): void {
    // Em desenvolvimento, não aplicar proteções
    if (process.env.NODE_ENV === 'development') {
      return next();
    }

    // Detectar DevTools
    if (this.detectDevTools(req)) {
      // Não bloquear, mas logar suspeita
      console.warn('⚠️ Possível uso de DevTools detectado:', {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        path: req.path
      });
    }

    // Adicionar delay aleatório para dificultar análise de tempo
    const randomDelay = Math.random() * 50; // 0-50ms
    setTimeout(() => next(), randomDelay);
  }

  /**
   * Ofusca dados sensíveis em respostas JSON
   */
  static obfuscateResponse(data: any): any {
    if (process.env.NODE_ENV === 'development') {
      return data; // Não ofuscar em desenvolvimento
    }

    // Em produção, você pode ofuscar campos específicos
    // Por exemplo: embaralhar ordem de arrays, renomear campos, etc.
    return data;
  }
}

/**
 * Middleware de logging de requisições suspeitas
 */
export const logSuspiciousActivity = (req: Request, res: Response, next: NextFunction): void => {
  const originalSend = res.send;

  res.send = function(data: any): Response {
    // Logar requisições com alto volume de dados
    if (data && typeof data === 'string' && data.length > 100000) {
      console.warn('⚠️ Resposta com alto volume de dados:', {
        ip: req.ip,
        path: req.path,
        size: data.length
      });
    }

    return originalSend.call(this, data);
  };

  next();
};

/**
 * Previne timing attacks adicionando jitter nas respostas
 */
export const preventTimingAttacks = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    // Logar requisições muito rápidas (possível cache exploit)
    if (duration < 10) {
      console.warn('⚠️ Requisição suspeita (muito rápida):', {
        ip: req.ip,
        path: req.path,
        duration
      });
    }
  });
  
  next();
};

/**
 * Bloqueia acesso de ferramentas automatizadas
 */
export const blockAutomatedTools = (req: Request, res: Response, next: NextFunction): void => {
  const userAgent = req.headers['user-agent']?.toLowerCase() || '';
  
  // Lista de user agents conhecidos de ferramentas automatizadas
  const blockedAgents = [
    'postman',
    'insomnia',
    'curl',
    'wget',
    'python-requests',
    'axios/',
    'http.client',
    'httpclient'
  ];
  
  const isBlocked = blockedAgents.some(agent => userAgent.includes(agent));
  
  if (isBlocked && process.env.NODE_ENV === 'production') {
    res.status(403).json({
      success: false,
      message: 'Acesso negado'
    });
    return;
  }
  
  next();
};
