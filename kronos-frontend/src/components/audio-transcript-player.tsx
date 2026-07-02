/**
 * 🎵 Audio Transcript Player
 * Player sincronizado que destaca a transcrição em tempo real
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { buildApiUrl } from '../config/api';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Download,
  FileText,
  Clock,
  Gauge
} from 'lucide-react';
import type { PlayerData, PlayerState, Word } from '../types/player';

interface AudioTranscriptPlayerProps {
  transcriptionId: number;
  onBack?: () => void;
}

export function AudioTranscriptPlayer({ transcriptionId, onBack }: AudioTranscriptPlayerProps) {
  const frontendMaxSpeakers = typeof (import.meta as any).env?.VITE_MAX_SPEAKERS !== 'undefined'
    ? parseInt((import.meta as any).env.VITE_MAX_SPEAKERS, 10)
    : undefined;
  const [playerData, setPlayerData] = useState<PlayerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [playerState, setPlayerState] = useState<PlayerState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    isMuted: false,
    playbackRate: 1,
    currentWordIndex: -1
  });

  const audioRef = useRef<HTMLAudioElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);

  // Carregar dados do player
  useEffect(() => {
    loadPlayerData();
  }, [transcriptionId]);

  const loadPlayerData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(buildApiUrl(`/api/transcricoes/${transcriptionId}/player`));
      const data = await response.json();

      if (data.success) {
        setPlayerData(data.data);
        
        // Se a API já retornou a duração, usar como fallback
        if (data.data.metadata.duration) {
          setPlayerState(prev => ({ ...prev, duration: data.data.metadata.duration }));
        }
      } else {
        setError(data.message || 'Erro ao carregar dados do player');
      }
    } catch (err) {
      console.error('Erro ao carregar player:', err);
      setError('Falha ao conectar com o servidor');
    } finally {
      setLoading(false);
    }
  };

  // Atualizar currentWordIndex baseado no currentTime
  useEffect(() => {
    if (!playerData?.transcriptParts) return;

    const index = findCurrentWordIndex(playerState.currentTime, playerData.transcriptParts);
    if (index !== playerState.currentWordIndex) {
      setPlayerState(prev => ({ ...prev, currentWordIndex: index }));
      
      // Scroll automático para a palavra ativa
      if (activeWordRef.current && transcriptRef.current) {
        activeWordRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
      }
    }
  }, [playerState.currentTime, playerData]);

  // Busca binária para encontrar palavra atual (performance O(log n))
  const findCurrentWordIndex = (time: number, words: Word[]): number => {
    let left = 0;
    let right = words.length - 1;
    let result = -1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const word = words[mid];
      if (!word) break;

      if (time >= word.start && time <= word.end) {
        return mid;
      } else if (time < word.start) {
        right = mid - 1;
      } else {
        result = mid;
        left = mid + 1;
      }
    }

    return result;
  };

  // Event listeners do audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playerData) return;

    const handleTimeUpdate = () => {
      setPlayerState(prev => ({ ...prev, currentTime: audio.currentTime }));
    };

    const handleLoadedMetadata = () => {
      setPlayerState(prev => ({ ...prev, duration: audio.duration }));
    };

    const handleEnded = () => {
      setPlayerState(prev => ({ ...prev, isPlaying: false }));
    };

    const handleError = (ev: any) => {
      const audio = ev.currentTarget as HTMLAudioElement;
      console.error('Audio playback error:', audio.error);
      setError('Erro na reprodução do áudio. Verifique se o arquivo está disponível e é suportado pelo navegador.');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
  audio.addEventListener('error', handleError as any);
    
    // Forçar reload do áudio
    audio.load();

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
  audio.removeEventListener('error', handleError as any);
    };
  }, [playerData]);

  // Controles de playback
  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playerState.isPlaying) {
      audio.pause();
      setPlayerState(prev => ({ ...prev, isPlaying: false }));
      return;
    }

    // Try to play and handle promise rejection (autoplay policies)
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        setPlayerState(prev => ({ ...prev, isPlaying: true }));
      }).catch((err: any) => {
        console.error('Erro ao reproduzir áudio:', err);
        setPlayerState(prev => ({ ...prev, isPlaying: false }));
        // Informar usuário
        alert('Não foi possível reproduzir o áudio automaticamente. Verifique o arquivo ou permita reprodução no navegador.');
      });
    } else {
      // fallback
      setPlayerState(prev => ({ ...prev, isPlaying: true }));
    }
  }, [playerState.isPlaying]);

  const skip = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + seconds));
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.muted = !audio.muted;
    setPlayerState(prev => ({ ...prev, isMuted: !prev.isMuted }));
  }, []);

  const changeVolume = useCallback((value: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    const newVolume = Math.max(0, Math.min(1, value));
    audio.volume = newVolume;
    setPlayerState(prev => ({ ...prev, volume: newVolume, isMuted: false }));
    audio.muted = false;
  }, []);

  const changePlaybackRate = useCallback((rate: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.playbackRate = rate;
    setPlayerState(prev => ({ ...prev, playbackRate: rate }));
  }, []);

  const seekTo = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = time;
  }, []);

  // Atalhos de teclado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Não capturar se estiver em um input/textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlayPause();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          skip(-10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          skip(10);
          break;
        case 'KeyM':
          e.preventDefault();
          toggleMute();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlayPause, skip, toggleMute]);

  // Download handlers (usar buildApiUrl para consistência e CORS)
  const downloadAudio = useCallback(() => {
    const url = buildApiUrl(`/api/transcricoes/${transcriptionId}/download-audio`);
    window.open(url, '_blank');
  }, [transcriptionId]);

  const downloadTranscript = useCallback(async (format: 'pdf') => {
    try {
      const response = await fetch(buildApiUrl(`/api/transcricoes/${transcriptionId}/download-${format}`));
      if (!response.ok) {
        const text = await response.text().catch(() => null);
        console.error('Erro no download transcript response:', response.status, text);
        throw new Error('Falha ao baixar arquivo');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transcricao_${transcriptionId}_${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Erro ao baixar transcrição:', err);
      alert('Erro ao baixar transcrição. Tente novamente.');
    }
  }, [transcriptionId]);

  // Formatar tempo para exibição
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !playerData) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-destructive">{error || 'Dados não encontrados'}</p>
          {onBack && (
            <Button onClick={onBack} className="mt-4" variant="outline">
              Voltar
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                {playerData.metadata.filename}
              </CardTitle>
              <div className="flex gap-2 mt-2">
                {playerData.metadata.hasSpeakers && (
                  <Badge variant="secondary">
                    {playerData.metadata.numberOfSpeakers} Interlocutores
                  </Badge>
                )}
                {frontendMaxSpeakers && (
                  <div className="text-xs text-muted-foreground self-center ml-2">Max detectável: {frontendMaxSpeakers}</div>
                )}
                <Badge variant="outline">
                  {playerData.metadata.format?.toUpperCase()}
                </Badge>
              </div>
            </div>
            {onBack && (
              <Button onClick={onBack} variant="outline">
                Voltar
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Player Controls */}
      <Card>
        <CardContent className="p-6 space-y-4">
          {/* Audio element (hidden) */}
          <audio
            ref={audioRef}
            src={buildApiUrl(playerData.audioUrl)}
            preload="metadata"
          />

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>{formatTime(playerState.currentTime)}</span>
              <span>/</span>
              <span>{formatTime(playerState.duration)}</span>
            </div>
            <input
              type="range"
              min="0"
              max={playerState.duration || 100}
              value={playerState.currentTime}
              onChange={(e) => seekTo(parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
              aria-label="Progress bar"
            />
          </div>

          {/* Main controls */}
          <div className="flex items-center justify-center gap-4">
            <Button
              onClick={() => skip(-10)}
              variant="outline"
              size="icon"
              aria-label="Voltar 10 segundos (← seta esquerda)"
              title="Voltar 10s (←)"
            >
              <SkipBack className="w-4 h-4" />
            </Button>

            <Button
              onClick={togglePlayPause}
              size="icon"
              className="w-14 h-14"
              aria-label={playerState.isPlaying ? 'Pausar (Espaço)' : 'Reproduzir (Espaço)'}
              title={playerState.isPlaying ? 'Pausar (Espaço)' : 'Play (Espaço)'}
            >
              {playerState.isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </Button>

            <Button
              onClick={() => skip(10)}
              variant="outline"
              size="icon"
              aria-label="Avançar 10 segundos (→ seta direita)"
              title="Avançar 10s (→)"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>

          {/* Volume and Speed controls */}
          <div className="flex items-center justify-between gap-4">
            {/* Volume */}
            <div className="flex items-center gap-2 flex-1">
              <Button
                onClick={toggleMute}
                variant="ghost"
                size="icon"
                aria-label="Mute/Unmute (M)"
                title="Mute (M)"
              >
                {playerState.isMuted || playerState.volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </Button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={playerState.isMuted ? 0 : playerState.volume}
                onChange={(e) => changeVolume(parseFloat(e.target.value))}
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
                aria-label="Volume"
              />
            </div>

            {/* Playback speed */}
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-muted-foreground" />
              <select
                value={playerState.playbackRate}
                onChange={(e) => changePlaybackRate(parseFloat(e.target.value))}
                className="px-2 py-1 border rounded text-sm bg-background"
                aria-label="Velocidade de reprodução"
              >
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1">1x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2x</option>
              </select>
            </div>
          </div>

          {/* Download buttons */}
          <div className="flex gap-2 pt-4 border-t">
            <Button onClick={downloadAudio} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Áudio
            </Button>
            <Button onClick={() => downloadTranscript('pdf')} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Synchronized Transcript */}
      <Card>
        <CardHeader>
          <CardTitle>Transcrição Sincronizada</CardTitle>
          <p className="text-sm text-muted-foreground">
            A palavra destacada acompanha o áudio em tempo real
          </p>
        </CardHeader>
        <CardContent>
          <div
            ref={transcriptRef}
            className="max-h-96 overflow-y-auto p-4 bg-gray-50 rounded-lg leading-relaxed"
            style={{ scrollBehavior: 'smooth' }}
          >
            {playerData.transcriptParts.map((word, index) => (
              <span
                key={index}
                ref={index === playerState.currentWordIndex ? activeWordRef : null}
                className={`inline-block px-1 py-0.5 rounded transition-all duration-200 cursor-pointer ${
                  index === playerState.currentWordIndex
                    ? 'bg-primary text-primary-foreground font-semibold scale-105'
                    : 'hover:bg-gray-200'
                }`}
                onClick={() => seekTo(word.start)}
                title={`${formatTime(word.start)} - Clique para pular`}
              >
                {word.text}{' '}
              </span>
            ))}
          </div>

          {/* Keyboard shortcuts help */}
          <div className="mt-4 p-3 bg-muted rounded text-sm space-y-1">
            <p className="font-semibold">Atalhos de Teclado:</p>
            <div className="grid grid-cols-2 gap-2 text-muted-foreground">
              <span>• Espaço: Play/Pause</span>
              <span>• M: Mute/Unmute</span>
              <span>• ← (seta esquerda): -10s</span>
              <span>• → (seta direita): +10s</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
