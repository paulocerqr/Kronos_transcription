/**
 * Configuração da API para diferentes ambientes
 */

// Função para detectar o ambiente
const getEnvironment = (): 'development' | 'production' => {
  // Se estivermos rodando em localhost, é desenvolvimento
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'development';
  }
  return 'production';
};

// Função para obter a URL base da API
const getApiBaseUrl = (): string => {
  const env = getEnvironment();
  
  if (env === 'development') {
    return 'http://localhost:3001';
  }
  
  // Em produção, usar a mesma origem (protocolo + domínio) do frontend
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;
  
  // Se você configurou uma variável de ambiente específica para a API
  if ((import.meta as any).env?.VITE_API_BASE_URL) {
    return (import.meta as any).env.VITE_API_BASE_URL;
  }
  
  // Para Traefik configurado com PathPrefix('/api')
  // A API está na mesma URL base mas com o path /api
  return `${protocol}//${hostname}`;
};

// Função para obter a URL base para WebSocket
const getWebSocketUrl = (): string => {
  const env = getEnvironment();
  
  if (env === 'development') {
    return 'http://localhost:3001';
  }
  
  // Em produção com Traefik, usar a mesma URL base
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const hostname = window.location.hostname;
  
  // Se você configurou uma variável específica para WebSocket
  if ((import.meta as any).env?.VITE_WEBSOCKET_URL) {
    return (import.meta as any).env.VITE_WEBSOCKET_URL;
  }
  
  // Para Traefik configurado com PathPrefix('/api')
  // WebSocket deve usar a mesma URL base
  return `${window.location.protocol}//${hostname}`;
};

// Exportar a configuração
export const API_CONFIG = {
  BASE_URL: getApiBaseUrl(),
  WEBSOCKET_URL: getWebSocketUrl(),
  ENDPOINTS: {
    CHECK_DUPLICATE: (hash: string) => `/api/videos/check-duplicate/${hash}`,
    UPLOAD: '/api/videos/upload',
    VIDEO_STATUS: (videoId: number) => `/api/videos/${videoId}/status`,
  }
} as const;

// Exportar função auxiliar para construir URLs completas
export const buildApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Log para debug (apenas em desenvolvimento)
if (getEnvironment() === 'development') {
  console.log('🔧 API Configuration:', {
    environment: getEnvironment(),
    baseUrl: API_CONFIG.BASE_URL,
    hostname: window.location.hostname,
    protocol: window.location.protocol
  });
}
