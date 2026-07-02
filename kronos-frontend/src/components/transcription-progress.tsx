import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Clock, CheckCircle2, XCircle, Loader2, Upload, Music, Settings, FileText } from 'lucide-react';
import { getTranscriptionResult } from '../lib/media-service';
import { API_CONFIG } from '../config/api';

interface ProgressUpdate {
  videoId: number;
  stage: 'upload' | 'extraction' | 'preprocessing' | 'transcription' | 'complete' | 'error';
  progress: number;
  message: string;
  eta?: number;
}

interface ElapsedTime {
  minutes: number;
  seconds: number;
}

interface TranscriptionProgressProps {
  videoId: number;
  onComplete?: (result: {
    transcription?: string;
    transcriptionWithSpeakers?: string;
    numberOfSpeakers?: number;
    hasDiarization?: boolean;
    transcriptionId?: number;
  }) => void;
}

const stageIcons = {
  upload: Upload,
  extraction: Music,
  preprocessing: Settings,
  transcription: FileText,
  complete: CheckCircle2,
  error: XCircle,
};

const stageColors = {
  upload: 'bg-blue-500',
  extraction: 'bg-purple-500',
  preprocessing: 'bg-yellow-500',
  transcription: 'bg-green-500',
  complete: 'bg-emerald-500',
  error: 'bg-red-500',
};

const stageTitles = {
  upload: 'Upload',
  extraction: 'Extração de Áudio',
  preprocessing: 'Pré-processamento',
  transcription: 'Transcrição',
  complete: 'Concluído',
  error: 'Erro',
};

export function TranscriptionProgress({ videoId, onComplete }: TranscriptionProgressProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [progress, setProgress] = useState<ProgressUpdate>({
    videoId,
    stage: 'upload',
    progress: 0,
    message: 'Iniciando...',
  });
  const [isConnected, setIsConnected] = useState(false);
  const [elapsedTime, setElapsedTime] = useState<ElapsedTime>({ minutes: 0, seconds: 0 });
  const [startTime] = useState<number>(Date.now());
  const [finalTime, setFinalTime] = useState<ElapsedTime | null>(null);

  // Timer para contar o tempo decorrido
  useEffect(() => {
    if (progress.stage === 'complete' || progress.stage === 'error') {
      // Salvar o tempo final quando completar
      if (!finalTime) {
        setFinalTime({ ...elapsedTime });
      }
      return;
    }

    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setElapsedTime({
        minutes: Math.floor(elapsed / 60),
        seconds: elapsed % 60,
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [progress.stage, startTime, elapsedTime, finalTime]);

  useEffect(() => {
    console.log('🔌 Tentando conectar WebSocket...');
    console.log('🔌 URL WebSocket:', API_CONFIG.WEBSOCKET_URL);
    console.log('🔌 VideoId:', videoId);

    const newSocket = io(API_CONFIG.WEBSOCKET_URL, {
      transports: ['websocket', 'polling'],
      forceNew: true,
      timeout: 10000,
      path: '/socket.io/',
      // Para produção, usar a mesma URL mas com configuração específica
      extraHeaders: {
        'Origin': window.location.origin
      }
    });

    newSocket.on('connect', () => {
      console.log('✅ WebSocket conectado!');
      setIsConnected(true);
      newSocket.emit('subscribe', videoId);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ WebSocket desconectado:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Erro de conexão WebSocket:', error);
      setIsConnected(false);
    });

    newSocket.on('progress', (update: ProgressUpdate) => {
      console.log('📊 Progresso recebido:', update);
      setProgress(update);
      
      if (update.stage === 'complete' && onComplete) {
        setTimeout(async () => {
          const result = await getTranscriptionResult(videoId);
          if (result.isCompleted) {
            onComplete({
              transcription: result.transcription,
              transcriptionWithSpeakers: result.transcriptionWithSpeakers,
              numberOfSpeakers: result.numberOfSpeakers,
              hasDiarization: result.hasDiarization,
              transcriptionId: result.transcriptionId,
            });
          }
        }, 1000);
      }
    });

    setSocket(newSocket);

    return () => {
      if (newSocket) {
        newSocket.emit('unsubscribe', videoId);
        newSocket.close();
      }
    };
  }, [videoId, onComplete]);

  const formatTime = (minutes: number, seconds: number): string => {
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Função para obter a cor da barra de progresso baseada no progresso
  const getProgressColor = (progress: number): string => {
    if (progress < 25) return 'bg-gradient-to-r from-blue-400 to-blue-600';
    if (progress < 50) return 'bg-gradient-to-r from-purple-400 to-purple-600';
    if (progress < 75) return 'bg-gradient-to-r from-yellow-400 to-amber-600';
    if (progress < 100) return 'bg-gradient-to-r from-green-400 to-green-600';
    return 'bg-gradient-to-r from-emerald-400 to-emerald-600';
  };

  const Icon = stageIcons[progress.stage];
  const stageColor = stageColors[progress.stage];
  const stageTitle = stageTitles[progress.stage];

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${stageColor} text-white`}>
              {progress.stage === 'transcription' || progress.stage === 'preprocessing' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Icon className="h-5 w-5" />
              )}
            </div>
            <div>
              <CardTitle className="text-xl">{stageTitle}</CardTitle>
              <CardDescription className="text-sm mt-1">
                {progress.message}
              </CardDescription>
            </div>
          </div>
          {progress.stage !== 'complete' && progress.stage !== 'error' && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="font-mono">{formatTime(elapsedTime.minutes, elapsedTime.seconds)}</span>
            </div>
          )}
          {(progress.stage === 'complete' || progress.stage === 'error') && finalTime && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="font-mono">Tempo total: {formatTime(finalTime.minutes, finalTime.seconds)}</span>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Progresso</span>
            <span className="text-muted-foreground">{progress.progress}%</span>
          </div>
          <Progress 
            value={progress.progress} 
            className="h-3 transition-all duration-500 ease-out"
            indicatorClassName={getProgressColor(progress.progress)}
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <Badge 
            variant={progress.stage === 'upload' || progress.progress >= 10 ? 'default' : 'outline'}
            className="transition-colors"
          >
            <Upload className="h-3 w-3 mr-1" />
            Upload
          </Badge>
          <Badge 
            variant={progress.stage === 'extraction' || progress.progress >= 20 ? 'default' : 'outline'}
            className="transition-colors"
          >
            <Music className="h-3 w-3 mr-1" />
            Extração
          </Badge>
          <Badge 
            variant={progress.stage === 'preprocessing' || progress.progress >= 35 ? 'default' : 'outline'}
            className="transition-colors"
          >
            <Settings className="h-3 w-3 mr-1" />
            Pré-processamento
          </Badge>
          <Badge 
            variant={progress.stage === 'transcription' || progress.progress >= 60 ? 'default' : 'outline'}
            className="transition-colors"
          >
            <FileText className="h-3 w-3 mr-1" />
            Transcrição
          </Badge>
          <Badge 
            variant={progress.stage === 'complete' ? 'default' : 'outline'}
            className="transition-colors"
          >
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completo
          </Badge>
        </div>

        {!isConnected && progress.stage !== 'complete' && (
          <div className="flex items-center gap-2 text-sm text-yellow-600 bg-yellow-50 p-3 rounded-md">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Reconectando ao servidor...</span>
          </div>
        )}

        {progress.stage === 'error' && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-md">
            <XCircle className="h-4 w-4" />
            <span>{progress.message}</span>
          </div>
        )}

        {progress.stage === 'complete' && (
          <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-3 rounded-md">
            <CheckCircle2 className="h-4 w-4" />
            <span>✨ {progress.message}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
