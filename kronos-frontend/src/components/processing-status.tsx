"use client";

import type React from "react";
import { useEffect, useState } from "react";

interface ElapsedTime {
  minutes: number;
  seconds: number;
}

const Fingerprint: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 11c0-2.5 2-4.5 4.5-4.5M12 11c0 2.5-2 4.5-4.5 4.5M12 2v2M12 20v2M4.2 7.8l1.4 1.4M18.4 14.6l1.4 1.4M2 12h2M20 12h2"
    />
  </svg>
);

const Search: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
    />
  </svg>
);

const Music: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 17V5l12-2v12"
    />
    <circle
      cx="6"
      cy="17"
      r="3"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const UploadIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12v8M8 8l4-4 4 4"
    />
  </svg>
);

const FileText: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M7 7h6M7 11h10M7 15h6M14 3v4a1 1 0 001 1h4"
    />
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M14 3h.01"
    />
  </svg>
);

const CheckCircle: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12l2 2 4-4"
    />
    <circle
      cx="12"
      cy="12"
      r="9"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface ProcessingStatusProps {
  status:
    | "hashing"
    | "checking"
    | "extracting"
    | "uploading"
    | "transcribing"
    | "duplicate";
  progress: number;
  errorMessage?: string;
}

const statusConfig = {
  hashing: {
    label: "Calculando hash do ficheiro",
    description: "A gerar identificador único...",
    icon: Fingerprint,
  },
  checking: {
    label: "🔍 Verificando duplicatas",
    description: "A consultar base de dados para evitar reprocessamento...",
    icon: Search,
  },
  extracting: {
    label: "Extraindo áudio do vídeo",
    description: "A processar com FFmpeg...",
    icon: Music,
  },
  uploading: {
    label: "Enviando para o servidor",
    description: "A carregar ficheiro de áudio...",
    icon: UploadIcon,
  },
  transcribing: {
    label: "Transcrevendo áudio",
    description: "A processar com IA...",
    icon: FileText,
  },
  duplicate: {
    label: " Arquivo já processado",
    description: "Transcrição encontrada na base de dados!",
    icon: CheckCircle,
  },
};

export function ProcessingStatus({ status, progress }: ProcessingStatusProps) {
  const config = statusConfig[status];
  const [elapsedTime, setElapsedTime] = useState<ElapsedTime>({
    minutes: 0,
    seconds: 0,
  });
  const [startTime] = useState<number>(Date.now());

  // Timer para contar o tempo decorrido
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setElapsedTime({
        minutes: Math.floor(elapsed / 60),
        seconds: elapsed % 60,
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [startTime]);

  const formatTime = (minutes: number, seconds: number): string => {
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  // Função para obter a cor da barra de progresso baseada no progresso
  const getProgressColor = (progress: number): string => {
    if (progress < 25) return "from-blue-400 to-blue-600";
    if (progress < 50) return "from-purple-400 to-purple-600";
    if (progress < 75) return "from-yellow-400 to-amber-600";
    if (progress < 100) return "from-green-400 to-green-600";
    return "from-emerald-400 to-emerald-600";
  };

  if (!config) {
    console.error(`[v0] Invalid status: ${status}`);
    return null;
  }

  const IconComponent = config.icon;

  return (
    <div className="rounded-xl border border-border bg-card p-6 md:p-8 z-3 relative hover-lift glass-effect">
      <div className="space-y-6">
        {/* Status Header */}
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-primary/10 p-3 animate-pulse">
            <IconComponent className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-lg font-semibold text-foreground">
              {config.label}
            </h3>
            <p className="text-sm text-muted-foreground">
              {config.description}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        {status === "extracting" && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progresso</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground font-mono">
                  ⏱️ {formatTime(elapsedTime.minutes, elapsedTime.seconds)}
                </span>
                <span className="font-medium text-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${getProgressColor(
                  progress
                )} transition-all duration-300 ease-out animate-shimmer`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {(status === "hashing" ||
          status === "checking" ||
          status === "uploading" ||
          status === "transcribing") && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <div className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                <div className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                <div className="h-2 w-2 rounded-full bg-primary animate-bounce" />
              </div>
              <span className="text-sm text-muted-foreground">
                {status === "checking" ? "Verificando..." : "A processar..."}
              </span>
            </div>
            <span className="text-xs text-muted-foreground font-mono">
              ⏱️ {formatTime(elapsedTime.minutes, elapsedTime.seconds)}
            </span>
          </div>
        )}

        {status === "duplicate" && (
          <div className="flex items-center gap-2 animate-scale-in">
            <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-green-600" />
            </div>
            <span className="text-sm text-green-700 font-medium">
              Duplicata encontrada!
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
