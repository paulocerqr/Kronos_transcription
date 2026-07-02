"use client";

import { useState } from "react";
import { Button } from "../components/ui/button";
import { buildApiUrl } from '../config/api';

interface TranscriptionResultProps {
  transcription: string;
  transcriptionWithSpeakers?: string;
  numberOfSpeakers?: number;
  hasDiarization?: boolean;
  transcriptionId?: number;
}

export function TranscriptionResult({
  transcription,
  transcriptionWithSpeakers,
  numberOfSpeakers,
  hasDiarization,
  transcriptionId,
}: TranscriptionResultProps) {
  const [copied, setCopied] = useState(false);
  const [showDiarization, setShowDiarization] = useState(true);
  const [downloading, setDownloading] = useState(false);


  const handleCopy = async () => {
    const textToCopy =
      showDiarization && transcriptionWithSpeakers
        ? transcriptionWithSpeakers
        : transcription;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        // Fallback para ambientes sem clipboard API (ex: http on some browsers)
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Erro ao copiar para clipboard:', err);
      alert('Não foi possível copiar automaticamente. Selecione o texto e pressione Ctrl+C.');
    }
  };

  const handleDownloadPDF = async () => {
    if (!transcriptionId) {
      alert("ID da transcrição não disponível");
      return;
    }

    setDownloading(true);
    try {
      const response = await fetch(buildApiUrl(`/api/transcricoes/${transcriptionId}/download-pdf`), {
        method: 'GET'
      });

      if (!response.ok) {
        const text = await response.text().catch(() => null);
        console.error('Erro no download-pdf response:', response.status, text);
        throw new Error("Falha ao baixar PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transcricao_${transcriptionId}_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

    } catch (error) {
      console.error("❌ Erro ao baixar PDF:", error);
      alert("Erro ao baixar PDF. Tente novamente.");
    } finally {
      setDownloading(false);
    }
  };

  const currentText =
    showDiarization && transcriptionWithSpeakers
      ? transcriptionWithSpeakers
      : transcription;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden relative z-3 hover-lift glass-effect">
      {/* Header */}
      <div className="flex items-center justify-between p-4 md:p-6 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2 animate-float">
            <svg
              className="h-5 w-5 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3M3 11h18M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              Transcrição Completa
              {hasDiarization && numberOfSpeakers && numberOfSpeakers > 1 && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                   {numberOfSpeakers} interlocutores
                </span>
              )}
            </h3>
            <p className="text-sm text-muted-foreground">
              {currentText.split(" ").length} palavras
              {hasDiarization && numberOfSpeakers && numberOfSpeakers > 1 && (
                <span className="ml-2">
                  • Identificação de interlocutores ativa
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={handleCopy}
            variant="outline"
            size="sm"
            className="gap-2 bg-transparent hover:scale-105 transition-transform duration-200"
          >
            {copied ? (
              <>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4"
                  />
                </svg>
                Copiado!
              </>
            ) : (
              <>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 16h8M8 12h8M8 8h8"
                  />
                </svg>
                Copiar
              </>
            )}
          </Button>

          <Button
            onClick={handleDownloadPDF}
            variant="outline"
            size="sm"
            className={`gap-2 bg-transparent transition-transform duration-200 ${
              transcriptionId && !downloading ? 'hover:scale-105' : 'opacity-50 cursor-not-allowed'
            }`}
            disabled={downloading || !transcriptionId}
            title={!transcriptionId ? "ID da transcrição não disponível" : "Baixar transcrição em PDF"}
          >
              {downloading ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Baixando...
                </>
              ) : (
                <>
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                    />
                  </svg>
                  Baixar PDF
                </>
              )}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 md:p-6">
        <div className="prose prose-invert max-w-none">
          <div className="text-foreground leading-relaxed whitespace-pre-wrap">
            {hasDiarization && showDiarization && transcriptionWithSpeakers ? (
              <div
                dangerouslySetInnerHTML={{
                  __html: transcriptionWithSpeakers
                    .replace(
                      /\*\*\[([^\]]+)\]:\*\*/g,
                      '<strong class="text-primary">[$1]:</strong>'
                    )
                    .replace(/\n/g, "<br/>"),
                }}
              />
            ) : (
              <span>{currentText}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
