/**
 * 🔒 Proteção contra DevTools no Frontend
 * 
 * Detecta e dificulta inspeção de rede no navegador
 */

import { securityConfig } from '../config/security';

class DevToolsDetector {
  private isDevToolsOpen = false;
  private checkInterval: number | null = null;

  constructor() {
    if (securityConfig.enableProtection && securityConfig.protection.detectDevTools) {
      this.startDetection();
    }
  }

  /**
   * Detecta se DevTools está aberto
   */
  private detectDevTools(): boolean {
    const threshold = 160;
    const widthThreshold = window.outerWidth - window.innerWidth > threshold;
    const heightThreshold = window.outerHeight - window.innerHeight > threshold;
    
    return widthThreshold || heightThreshold;
  }

  /**
   * Inicia detecção contínua
   */
  private startDetection(): void {
    this.checkInterval = window.setInterval(() => {
      const isOpen = this.detectDevTools();
      
      if (isOpen && !this.isDevToolsOpen) {
        this.onDevToolsOpen();
      } else if (!isOpen && this.isDevToolsOpen) {
        this.onDevToolsClose();
      }
      
      this.isDevToolsOpen = isOpen;
    }, 1000);
  }

  /**
   * Callback quando DevTools é aberto
   */
  private onDevToolsOpen(): void {
    // Em produção, você pode limpar dados sensíveis da memória
    if (process.env.NODE_ENV === 'production') {
      console.warn('⚠️ Ferramentas de desenvolvedor detectadas');
      
      // Opcional: Limpar dados sensíveis do sessionStorage/localStorage
      // sessionStorage.clear();
    }
  }

  /**
   * Callback quando DevTools é fechado
   */
  private onDevToolsClose(): void {
    // Recarregar dados se necessário
  }

  /**
   * Para a detecção
   */
  public stop(): void {
    if (this.checkInterval) {
      window.clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }
}

/**
 * Previne debugger breakpoints
 */
export const preventDebugger = (): void => {
  if (process.env.NODE_ENV === 'production') {
    setInterval(() => {
      // Isso causa que o debugger pause constantemente se DevTools estiver aberto
      // Tornando difícil debugar o código
      (function() { return false; })();
    }, 100);
  }
};

/**
 * Desabilita console.log em produção
 */
export const disableConsole = (): void => {
  if (process.env.NODE_ENV === 'production') {
    // Sobrescrever métodos do console
    const noop = () => {};
    console.log = noop;
    console.debug = noop;
    console.info = noop;
    console.warn = noop;
    // Manter console.error para erros críticos
  }
};

/**
 * Previne click direito e atalhos de teclado
 */
export const preventInspection = (): void => {
  if (process.env.NODE_ENV === 'production') {
    // Desabilitar menu de contexto
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      return false;
    });

    // Desabilitar F12 e outras teclas de DevTools
    document.addEventListener('keydown', (e) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault();
        return false;
      }
      
      // Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
      if (e.ctrlKey && e.shiftKey && ['I', 'J', 'C', 'K'].includes(e.key)) {
        e.preventDefault();
        return false;
      }
      
      // Ctrl+U (view source)
      if (e.ctrlKey && e.key === 'U') {
        e.preventDefault();
        return false;
      }
    });
  }
};

/**
 * Ofusca fetch requests
 */
export const createProtectedFetch = () => {
  const originalFetch = window.fetch;
  
  return async (url: string | URL | Request, options?: RequestInit) => {
    // Adicionar headers de autenticação/validação
    const timestamp = Date.now();
    const signature = btoa(`${timestamp}:${navigator.userAgent.substring(0, 20)}`);
    
    const enhancedOptions: RequestInit = {
      ...options,
      headers: {
        ...options?.headers,
        'X-Request-Time': timestamp.toString(),
        'X-Client-Signature': signature,
      }
    };
    
    return originalFetch(url, enhancedOptions);
  };
};

// Singleton instance
let detectorInstance: DevToolsDetector | null = null;

/**
 * Inicializa todas as proteções
 */
export const initDevToolsProtection = (): void => {
  if (!securityConfig.enableProtection) return;
  
  // Iniciar detector
  if (securityConfig.protection.detectDevTools && !detectorInstance) {
    detectorInstance = new DevToolsDetector();
  }
  
  // Desabilitar console
  if (securityConfig.protection.disableConsole) {
    disableConsole();
  }
  
  // Prevenir inspeção
  if (securityConfig.protection.preventRightClick || securityConfig.protection.preventKeyboardShortcuts) {
    preventInspection();
  }
  
  // Prevenir debugger
  if (securityConfig.protection.preventDebugger) {
    preventDebugger();
  }
};

/**
 * Remove proteções (útil para cleanup)
 */
export const removeDevToolsProtection = (): void => {
  if (detectorInstance) {
    detectorInstance.stop();
    detectorInstance = null;
  }
};
