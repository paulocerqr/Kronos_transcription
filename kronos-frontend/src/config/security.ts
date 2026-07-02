/**
 * 🔒 Configurações de Segurança
 * 
 * Controla quais proteções estão ativas
 */

export const securityConfig = {
  // Ativar proteções apenas em produção
  enableProtection: process.env.NODE_ENV === 'production',
  
  // Proteções específicas
  protection: {
    // Detectar DevTools abertos
    detectDevTools: true,
    
    // Desabilitar console em produção
    disableConsole: true,
    
    // Prevenir click direito
    preventRightClick: false, // Desativado por padrão (pode incomodar usuários)
    
    // Prevenir atalhos de teclado (F12, Ctrl+Shift+I, etc)
    preventKeyboardShortcuts: false, // Desativado por padrão
    
    // Prevenir debugger
    preventDebugger: false, // Desativado por padrão (muito agressivo)
    
    // Adicionar jitter em requests (dificulta timing attacks)
    addRequestJitter: true,
    
    // Ofuscar dados em produção
    obfuscateData: false, // Desativado (pode quebrar funcionalidades)
  },
  
  // Rate limiting
  rateLimit: {
    enabled: true,
    maxRequests: 100,
    windowMs: 15 * 60 * 1000, // 15 minutos
  },
  
  // Logging de atividades suspeitas
  logging: {
    enabled: true,
    logSuspiciousActivity: true,
    logHighVolumeRequests: true,
  }
};
