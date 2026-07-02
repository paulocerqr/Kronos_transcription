"use client";

import { useState, useEffect } from "react";
import { VideoUpload } from "../src/components/video-upload";
import { ProcessingStatus } from "../src/components/processing-status";
import { TranscriptionResult } from "../src/components/transcription-result";
import { TranscriptionProgress } from "../src/components/transcription-progress";
import { TranscriptionHistory } from "../src/components/transcription-history";
import { AudioTranscriptPlayer } from "../src/components/audio-transcript-player";
import { WelcomePage } from "../src/components/welcome-page";
import { ConfirmDialog } from "../src/components/confirm-dialog";
import { ErrorMessage } from "../src/components/error-message";
import { LoadingOverlay } from "../src/components/loading-spinner";
import {
  calculateHash,
  uploadForTranscription,
  checkForDuplicate,
} from "../src/lib/media-service";

type Status =
  | "idle"
  | "hashing"
  | "checking"
  | "extracting"
  | "uploading"
  | "transcribing"
  | "completed"
  | "error"
  | "duplicate";

export default function Home() {
  const [showWelcome, setShowWelcome] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [transcription, setTranscription] = useState("");
  const [transcriptionWithSpeakers, setTranscriptionWithSpeakers] =
    useState("");
  const [numberOfSpeakers, setNumberOfSpeakers] = useState<
    number | undefined
  >();
  const [hasDiarization, setHasDiarization] = useState(false);
  const [transcriptionId, setTranscriptionId] = useState<number | undefined>();
  const [videoId, setVideoId] = useState<number | undefined>();
  const [errorMessage, setErrorMessage] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerTranscriptionId, setPlayerTranscriptionId] = useState<
    number | undefined
  >();
  const [errorType, setErrorType] = useState<
    "error" | "warning" | "info" | "success"
  >("error");
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleGetStarted = () => {
    setShowWelcome(false);
  };

  const handleOpenPlayer = (transcriptionId: number) => {
    setPlayerTranscriptionId(transcriptionId);
    setShowPlayer(true);
    setShowHistory(false);
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
    setPlayerTranscriptionId(undefined);
  };

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setStatus("idle");
    setProgress(0);
    setTranscription("");
    setTranscriptionWithSpeakers("");
    setNumberOfSpeakers(undefined);
    setHasDiarization(false);
    setTranscriptionId(undefined);
    setVideoId(undefined);
    setErrorMessage("");
  };

  const resetAll = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setTranscription("");
    setTranscriptionWithSpeakers("");
    setNumberOfSpeakers(undefined);
    setHasDiarization(false);
    setTranscriptionId(undefined);
    setVideoId(undefined);
    setErrorMessage("");
    setShowResetConfirm(false);
  };

  const handleReset = () => {
    // Se tem transcrição ou está processando, mostrar confirmação
    if (transcription || (status !== "idle" && status !== "error")) {
      setShowResetConfirm(true);
    } else {
      resetAll();
    }
  };

  const handleTranscription = async () => {
    if (!file) return;

    try {
      setIsLoading(true);
      setStatus("hashing");
      setProgress(10);
      setErrorMessage("");

      console.log('🔍 Iniciando cálculo de hash para arquivo:', file.name);
      console.log('🔍 Crypto disponível:', typeof crypto !== 'undefined');
      console.log('🔍 Crypto.subtle disponível:', typeof crypto?.subtle !== 'undefined');

      const hash = await calculateHash(file);
      console.log('✅ Hash calculado:', hash);

      setStatus("checking");
      setProgress(25);
      const duplicateCheck = await checkForDuplicate(hash);

      if (duplicateCheck.isDuplicate && duplicateCheck.hasTranscription) {
        setTranscription(duplicateCheck.transcription!);
        if (duplicateCheck.transcriptionWithSpeakers) {
          setTranscriptionWithSpeakers(
            duplicateCheck.transcriptionWithSpeakers
          );
          setNumberOfSpeakers(duplicateCheck.numberOfSpeakers);
          setHasDiarization(duplicateCheck.hasDiarization || false);
        }
        if (duplicateCheck.transcriptionId) {
          setTranscriptionId(duplicateCheck.transcriptionId);
        } else {
          console.warn(
            "⚠️ App.tsx (Duplicate) - transcriptionId not found in duplicateCheck:",
            duplicateCheck
          );
        }
        setStatus("duplicate");
        setProgress(100);
        setErrorType("info");
        setErrorMessage(
          duplicateCheck.message ||
            "Arquivo já processado! Exibindo transcrição existente."
        );
        setIsLoading(false);
        return;
      }

      if (duplicateCheck.isDuplicate && !duplicateCheck.hasTranscription) {
        setStatus("duplicate");
        setProgress(50);
        setErrorType("warning");
        setErrorMessage(
          duplicateCheck.message ||
            "Este arquivo já está sendo processado. Aguarde a conclusão ou tente novamente em alguns minutos."
        );
        setIsLoading(false);
        return;
      }

      setStatus("uploading");
      setProgress(50);

      const result = await uploadForTranscription(file, hash, file.name);

      if (result.videoId) {
        setVideoId(result.videoId);

        // Se já tem transcrição (arquivo duplicado já processado)
        if (result.isExisting && result.transcription) {
          setTranscription(result.transcription);
          if (result.transcriptionWithSpeakers) {
            setTranscriptionWithSpeakers(result.transcriptionWithSpeakers);
            setNumberOfSpeakers(result.numberOfSpeakers);
            setHasDiarization(result.hasDiarization || false);
          }
          if (result.transcriptionId) {
            setTranscriptionId(result.transcriptionId);
          }
          setStatus("completed");
          setProgress(100);
          if (result.message) {
            setErrorType("info");
            setErrorMessage(result.message);
          }
        } else {
          // Processamento iniciado - aguardar WebSocket
          setStatus("transcribing");
        }
      }
      setIsLoading(false);
    } catch (error) {
      console.error('❌ Erro na transcrição:', error);
      setErrorType("error");
      
      // Tratar diferentes tipos de erro
      let errorMessage = "❌ Ocorreu um erro inesperado durante o processamento. Por favor, tente novamente.";
      
      if (error instanceof Error) {
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          errorMessage = "❌ Erro de conexão com o servidor. Verifique sua conexão com a internet e tente novamente.";
        } else if (error.message.includes('timeout')) {
          errorMessage = "❌ Timeout: O servidor demorou muito para responder. Tente novamente em alguns instantes.";
        } else {
          errorMessage = `❌ ${error.message}`;
        }
      }
      
      setErrorMessage(errorMessage);
      setStatus("error");
      setIsLoading(false);
    }
  };

  const handleTranscriptionComplete = (result: {
    transcription?: string;
    transcriptionWithSpeakers?: string;
    numberOfSpeakers?: number;
    hasDiarization?: boolean;
    transcriptionId?: number;
  }) => {
    setTranscription(result.transcription || "");
    if (result.transcriptionWithSpeakers) {
      setTranscriptionWithSpeakers(result.transcriptionWithSpeakers);
      setNumberOfSpeakers(result.numberOfSpeakers);
      setHasDiarization(result.hasDiarization || false);
    }
    if (result.transcriptionId) {
      setTranscriptionId(result.transcriptionId);
    }
    setStatus("completed");
    setProgress(100);
    setErrorType("success");
    setErrorMessage("Transcrição concluída com sucesso!");
  };

  // Show player page
  if (showPlayer && playerTranscriptionId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-800 via-green-900 to-teal-900 py-8">
        <div className="container mx-auto px-4">
          <AudioTranscriptPlayer
            transcriptionId={playerTranscriptionId}
            onBack={() => {
              handleClosePlayer();
              setShowHistory(true);
            }}
          />
        </div>
      </div>
    );
  }

  // Show history page
  if (showHistory) {
    return (
      <TranscriptionHistory
        onBack={() => setShowHistory(false)}
        onOpenPlayer={handleOpenPlayer}
      />
    );
  }

  // Mostrar página de boas-vindas
  if (showWelcome) {
    return <WelcomePage onGetStarted={handleGetStarted} />;
  }

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Loading Overlay */}
      <LoadingOverlay isLoading={isLoading} text="Processando seu arquivo..." />

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={showResetConfirm}
        onOpenChange={setShowResetConfirm}
        title="Confirmar reset"
        description="Tem certeza que deseja remover o arquivo atual? Toda a transcrição será perdida."
        confirmText="Sim, remover"
        cancelText="Cancelar"
        onConfirm={resetAll}
        variant="destructive"
      />

      <div className="absolute inset-0 bg-gradient-to-br from-emerald-800 via-green-900 to-teal-900" />

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl animate-pulse-glow" />
        <div
          className="absolute bottom-20 right-10 w-96 h-96 bg-green-500/15 rounded-full blur-3xl animate-pulse-glow"
          style={{ animationDelay: "1s" }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-3xl animate-pulse-glow"
          style={{ animationDelay: "2s" }}
        />
      </div>

      <div className="container mx-auto px-4 py-8 md:py-16 relative z-10">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* History Button */}
          <div className="flex justify-end">
            <button
              onClick={() => setShowHistory(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-lg border border-emerald-400/30 text-emerald-100 transition-all shadow-md hover:shadow-lg border-r-0"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Histórico
            </button>

            <button
              onClick={() => setShowWelcome(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-lg border border-emerald-400/30 text-emerald-100 transition-all shadow-md hover:shadow-lg border-l-0 ml-2"
              aria-label="Abrir guia de uso"
            >
              <svg
                className="h-4 w-4 text-white/100"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              <span className="text-sm font-medium text-emerald-100">
                Guia de Uso
              </span>
            </button>
          </div>

          <div className="text-center space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-3">
                <h1 className="text-5xl md:text-7xl font-bold text-balance bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent drop-shadow-sm">
                  Kronos
                </h1>
              </div>
              <div className="flex items-center justify-center gap-2 text-lg md:text-xl text-emerald-200">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                <p className="text-balance font-medium">
                  Transcrição de vídeo inteligente e rápida
                </p>
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full shadow-md border border-emerald-400/30">
                <svg
                  className="h-4 w-4 text-emerald-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                <span className="text-sm font-medium text-emerald-100">
                  Rápido
                </span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full shadow-md border border-emerald-400/30">
                <svg
                  className="h-4 w-4 text-emerald-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span className="text-sm font-medium text-emerald-100">
                  Seguro
                </span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full shadow-md border border-emerald-400/30">
                <svg
                  className="h-4 w-4 text-emerald-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                <span className="text-sm font-medium text-emerald-100">
                  Multi-speaker
                </span>
              </div>
            </div>
          </div>

          {/* Upload Section */}
          <VideoUpload
            file={file}
            onFileSelect={handleFileSelect}
            onTranscribe={handleTranscription}
            onRemove={handleReset}
            disabled={
              status !== "idle" &&
              status !== "completed" &&
              status !== "error" &&
              status !== "duplicate"
            }
          />

          {/* Error/Info Messages */}
          {errorMessage && (
            <ErrorMessage
              type={errorType}
              message={errorMessage}
              onDismiss={() => setErrorMessage("")}
            />
          )}

          {/* Processing Status - Real-time WebSocket Progress */}
          {videoId &&
            status !== "completed" &&
            status !== "error" &&
            status !== "duplicate" && (
              <TranscriptionProgress
                videoId={videoId}
                onComplete={handleTranscriptionComplete}
              />
            )}

          {/* Fallback Processing Status (for checking/hashing before upload) */}
          {!videoId && (status === "hashing" || status === "checking") && (
            <ProcessingStatus
              status={status}
              progress={progress}
              errorMessage=""
            />
          )}

          {/* Transcription Result */}
          {(status === "completed" || status === "duplicate") &&
            transcription && (
              <TranscriptionResult
                transcription={transcription}
                transcriptionWithSpeakers={transcriptionWithSpeakers}
                numberOfSpeakers={numberOfSpeakers}
                hasDiarization={hasDiarization}
                transcriptionId={transcriptionId}
              />
            )}
        </div>
      </div>
    </main>
  );
}
