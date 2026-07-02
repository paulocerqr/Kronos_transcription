import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';

export interface ProgressUpdate {
  videoId: number;
  stage: 'upload' | 'extraction' | 'preprocessing' | 'transcription' | 'complete' | 'error';
  progress: number;
  message: string;
  eta?: number;
}

class ProgressService {
  private io: SocketIOServer | null = null;
  private progressData: Map<number, ProgressUpdate> = new Map();

  public initialize(httpServer: HTTPServer): void {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: [
          'http://localhost:5173', // Development
          'https://kronos.ljit.com.br', // Production HTTPS
          'http://kronos.ljit.com.br',  // Production HTTP fallback
          process.env.FRONTEND_URL || 'http://localhost:5173'
        ].filter(Boolean),
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    this.io.on('connection', (socket) => {
      socket.on('subscribe', (videoId: number) => {
        socket.join(`video-${videoId}`);
        
        const currentProgress = this.progressData.get(videoId);
        if (currentProgress) {
          socket.emit('progress', currentProgress);
        }
      });

      socket.on('unsubscribe', (videoId: number) => {
        socket.leave(`video-${videoId}`);
      });

      socket.on('disconnect', () => {
      });
    });
  }

  public updateProgress(update: ProgressUpdate): void {
    if (!this.io) {
      return;
    }

    this.progressData.set(update.videoId, update);

    this.io.to(`video-${update.videoId}`).emit('progress', update);

    if (update.stage === 'complete' || update.stage === 'error') {
      setTimeout(() => {
        this.progressData.delete(update.videoId);
      }, 60000);
    }
  }

  public getProgress(videoId: number): ProgressUpdate | undefined {
    return this.progressData.get(videoId);
  }

  public clearProgress(videoId: number): void {
    this.progressData.delete(videoId);
  }
}

export const progressService = new ProgressService();
