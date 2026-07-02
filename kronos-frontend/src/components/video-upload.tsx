"use client";

import type React from "react";
import { useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { AlertDialog } from "../components/ui/alert-dialog";

const SUPPORTED_VIDEO_FORMATS = [
  "mp4",
  "avi",
  "mov",
  "mkv",
  "webm",
  "flv",
  "wmv",
];
const SUPPORTED_AUDIO_FORMATS = [
  "mp3",
  "wav",
  "m4a",
  "aac",
  "ogg",
  "flac",
  "wma",
];
const ALL_SUPPORTED_FORMATS = [
  ...SUPPORTED_VIDEO_FORMATS,
  ...SUPPORTED_AUDIO_FORMATS,
];

const isValidFileType = (file: File): boolean => {
  const isVideoType = file.type.startsWith("video/");
  const isAudioType = file.type.startsWith("audio/");

  const fileName = file.name.toLowerCase();
  const hasValidExtension = ALL_SUPPORTED_FORMATS.some((ext) =>
    fileName.endsWith(`.${ext}`)
  );

  return isVideoType || isAudioType || hasValidExtension;
};

const getFileTypeDisplay = (file: File): string => {
  const fileName = file.name.toLowerCase();
  const extension = fileName.split(".").pop()?.toUpperCase();

  if (extension && ALL_SUPPORTED_FORMATS.includes(extension.toLowerCase())) {
    return extension;
  }

  if (file.type) {
    const parts = file.type.split("/");
    return parts[1]?.toUpperCase() || "ARQUIVO";
  }

  return "ARQUIVO";
};

const getFileIcon = (file: File) => {
  const isVideo =
    file.type.startsWith("video/") ||
    SUPPORTED_VIDEO_FORMATS.some((ext) =>
      file.name.toLowerCase().endsWith(`.${ext}`)
    );

  if (isVideo) {
    return (
      <svg
        className="h-6 w-6 text-primary"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
        />
      </svg>
    );
  } else {
    return (
      <svg
        className="h-6 w-6 text-primary"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
        />
      </svg>
    );
  }
};

interface VideoUploadProps {
  file: File | null;
  onFileSelect: (file: File) => void;
  onTranscribe: () => void;
  onRemove: () => void;
  disabled: boolean;
}

export function VideoUpload({
  file,
  onFileSelect,
  onTranscribe,
  onRemove,
  disabled,
}: VideoUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      if (isValidFileType(droppedFile)) {
        onFileSelect(droppedFile);
      } else {
        setAlertMessage(
          `Formato de arquivo não suportado.\n\n` +
          `📹 Vídeos aceitos:\n${SUPPORTED_VIDEO_FORMATS.map(f => f.toUpperCase()).join(", ")}\n\n` +
          `🎵 Áudios aceitos:\n${SUPPORTED_AUDIO_FORMATS.map(f => f.toUpperCase()).join(", ")}`
        );
        setShowAlert(true);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (isValidFileType(selectedFile)) {
        onFileSelect(selectedFile);
      } else {
        setAlertMessage(
          `Formato de arquivo não suportado.\n\n` +
          `📹 Vídeos aceitos:\n${SUPPORTED_VIDEO_FORMATS.map(f => f.toUpperCase()).join(", ")}\n\n` +
          `🎵 Áudios aceitos:\n${SUPPORTED_AUDIO_FORMATS.map(f => f.toUpperCase()).join(", ")}`
        );
        setShowAlert(true);
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemove = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove();
  };

  return (
    <div className="space-y-6">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden backdrop-blur-sm hover:scale-[1.02] hover:shadow-2xl hover:shadow-black/50 ${
          isDragging
            ? "border-emerald-500 bg-emerald-500/20 scale-[1.02] shadow-2xl shadow-emerald-500/30"
            : "border-emerald-300 bg-white/60 hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-500/10"
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-green-500/5 to-teal-500/10 opacity-50" />

        <div className="relative p-10 md:p-16 text-center space-y-6">
          <div className="flex justify-center">
            <div
              className={`rounded-2xl p-6 transition-all duration-300 backdrop-blur-sm ${
                isDragging
                  ? "bg-emerald-500/40 scale-110 shadow-2xl shadow-emerald-500/40"
                  : "bg-gradient-to-br from-emerald-500/30 to-teal-500/30 hover:from-emerald-500/40 hover:to-teal-500/40 hover:scale-105"
              }`}
            >
              <svg
                className={`h-16 w-16 transition-all duration-300 ${
                  isDragging
                    ? "text-emerald-600 scale-110"
                    : "text-emerald-600"
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xl font-semibold text-foreground">
              {file ? file.name : "Arraste seu arquivo aqui"}
            </p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
              <strong>Vídeos:</strong> MP4, AVI, MOV, MKV, WebM
              <br />
              <strong>Áudios:</strong> MP3, WAV, M4A, AAC, OGG, FLAC
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center pt-4">
            <Button
              onClick={handleButtonClick}
              variant="outline"
              disabled={disabled}
              className="min-w-[180px] h-11 border-emerald-300 hover:bg-emerald-500/10 hover:border-emerald-400 transition-all duration-200 bg-white/80 backdrop-blur-sm hover:scale-105 hover:shadow-lg hover:shadow-emerald-500/30"
            >
              <svg
                className="h-5 w-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Selecionar Arquivo
            </Button>

            {file && (
              <Button
                onClick={onTranscribe}
                disabled={disabled}
                className="min-w-[180px] h-11 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 transition-all duration-200 hover:scale-105"
              >
                <svg
                  className="h-5 w-5 mr-2"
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
                Iniciar Transcrição
              </Button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,audio/*,.mp4,.avi,.mov,.mkv,.webm,.mp3,.wav,.m4a,.aac,.ogg,.flac"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {file && (
        <div className="rounded-xl bg-white/80 backdrop-blur-sm border border-emerald-200 p-5 shadow-lg hover:shadow-xl transition-all duration-200">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 p-3 shadow-sm">
              {getFileIcon(file)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {file.name}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {(file.size / (1024 * 1024)).toFixed(2)} MB •{" "}
                {getFileTypeDisplay(file)}
              </p>
            </div>
            <Button
              onClick={handleRemove}
              variant="ghost"
              size="sm"
              disabled={disabled}
              className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all duration-200 hover:scale-110"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </Button>
          </div>
        </div>
      )}

      {/* Alert Dialog */}
      <AlertDialog
        isOpen={showAlert}
        onClose={() => setShowAlert(false)}
        title="Formato não suportado"
        message={alertMessage}
        type="error"
      />
    </div>
  );
}
