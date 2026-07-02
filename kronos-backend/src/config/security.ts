import helmet from 'helmet';
import cors from 'cors';
import { Express } from 'express';

// Configuração de CORS
export const corsOptions = {
  origin: function (origin: string | undefined, callback: Function) {
    // Lista de origens permitidas
    const allowedOrigins = [
      'http://localhost:5173', // Development frontend
      'http://localhost:3000',
      'https://kronos.ljit.com.br', // Production domain with Traefik
      'http://kronos.ljit.com.br',  // HTTP fallback
      process.env.FRONTEND_URL || 'http://localhost:5173',
    ].filter(Boolean);

    // Permitir requisições sem origin (como Postman, curl, mobile apps)
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Não permitido pelo CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Configuração do Helmet para produção
export const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' as const },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' as const },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  ieNoOpen: true,
  noSniff: true,
  permittedCrossDomainPolicies: { permittedPolicies: 'none' as const },
  referrerPolicy: { policy: 'no-referrer' as const },
};

// Aplicar segurança no app
export const applySecurity = (app: Express) => {
  // CORS
  app.use(cors(corsOptions));

  // Helmet
  if (process.env.NODE_ENV === 'production') {
    app.use(helmet(helmetOptions));
  } else {
    // Em desenvolvimento, usar configuração mais permissiva
    app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }));
  }

  // Headers adicionais de segurança
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });
};

export default {
  corsOptions,
  helmetOptions,
  applySecurity,
};
