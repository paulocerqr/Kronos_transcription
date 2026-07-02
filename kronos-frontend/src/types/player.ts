/**
 * 🎵 Types para o Audio Player
 */

export interface Word {
  start: number;
  end: number;
  text: string;
  speaker?: string;
}

export interface PlayerData {
  id: number;
  audioUrl: string;
  transcriptParts: Word[];
  metadata: {
    filename: string;
    duration?: number; // Duração em segundos
    durationFormatted?: any; // Duração formatada (objeto ou string)
    format?: string;
    processedAt: string;
    hasSpeakers: boolean;
    numberOfSpeakers?: number;
    summary?: string;
  };
  fullText: string;
  speakerText?: string;
}

export interface PlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  currentWordIndex: number;
}
