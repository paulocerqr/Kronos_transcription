import { Button } from "./ui/button";

interface WelcomePageProps {
  onGetStarted: () => void;
}

export function WelcomePage({ onGetStarted }: WelcomePageProps) {
  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-800 via-green-900 to-teal-900" />

      {/* Animated background blobs */}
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

      {/* Content */}
      <div className="container mx-auto px-4 py-8 md:py-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="text-center space-y-6 mb-8">
            <h1 className="text-6xl md:text-8xl font-bold bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent drop-shadow-sm">
              Kronos
            </h1>
            <p className="text-2xl md:text-3xl text-emerald-200 font-medium">
              Transcrição de Vídeo Inteligente
            </p>
            <p className="text-lg text-emerald-300/80 max-w-2xl mx-auto">
              Converta seus vídeos em texto de forma rápida, precisa e com
              identificação automática de falantes.
            </p>
            
            {/* CTA Button - Moved to top */}
            <div className="pt-4">
              <Button
                onClick={onGetStarted}
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all hover:scale-105"
              >
                Começar Agora
                <svg
                  className="ml-2 h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </Button>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {/* Feature 1 */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-emerald-400/30 hover:border-emerald-400/50 transition-all hover:scale-105">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-4">
                <svg
                  className="h-6 w-6 text-emerald-300"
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
              </div>
              <h3 className="text-xl font-semibold text-emerald-100 mb-2">
                Processamento Rápido
              </h3>
              <p className="text-emerald-300/80">
                Transcrições em minutos com progresso em tempo real via WebSocket
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-emerald-400/30 hover:border-emerald-400/50 transition-all hover:scale-105">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-4">
                <svg
                  className="h-6 w-6 text-emerald-300"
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
              </div>
              <h3 className="text-xl font-semibold text-emerald-100 mb-2">
                Multi-Speaker
              </h3>
              <p className="text-emerald-300/80">
                Identificação automática de diferentes falantes no áudio
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-emerald-400/30 hover:border-emerald-400/50 transition-all hover:scale-105">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-4">
                <svg
                  className="h-6 w-6 text-emerald-300"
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
              </div>
              <h3 className="text-xl font-semibold text-emerald-100 mb-2">
                Export em PDF
              </h3>
              <p className="text-emerald-300/80">
                Baixe suas transcrições em formato PDF profissional
              </p>
            </div>
          </div>

          {/* How it works */}
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-8 border border-emerald-400/20 mb-12">
            <h2 className="text-2xl font-bold text-emerald-100 mb-6 text-center">
              Como Funciona?
            </h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-emerald-300">1</span>
                </div>
                <h4 className="font-semibold text-emerald-100 mb-2">
                  Faça Upload
                </h4>
                <p className="text-sm text-emerald-300/80">
                  Arraste ou selecione seu arquivo de vídeo ou áudio
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-emerald-300">2</span>
                </div>
                <h4 className="font-semibold text-emerald-100 mb-2">
                  Processamento
                </h4>
                <p className="text-sm text-emerald-300/80">
                  Aguarde enquanto extraímos e transcrevemos o áudio
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-emerald-300">3</span>
                </div>
                <h4 className="font-semibold text-emerald-100 mb-2">
                  Visualize
                </h4>
                <p className="text-sm text-emerald-300/80">
                  Veja a transcrição com identificação de falantes
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-emerald-300">4</span>
                </div>
                <h4 className="font-semibold text-emerald-100 mb-2">
                  Exporte
                </h4>
                <p className="text-sm text-emerald-300/80">
                  Baixe sua transcrição em formato PDF ou copie o texto
                </p>
              </div>
            </div>
          </div>

          {/* Supported Formats */}
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-emerald-400/20 mb-12">
            <h3 className="text-lg font-semibold text-emerald-100 mb-4 text-center">
              Formatos Suportados
            </h3>
            <div className="flex flex-wrap justify-center gap-3">
              {["MP4", "AVI", "MOV", "MKV", "WEBM", "MP3", "WAV", "M4A", "AAC"].map(
                (format) => (
                  <span
                    key={format}
                    className="px-4 py-2 bg-emerald-500/20 rounded-full text-sm font-medium text-emerald-200 border border-emerald-400/30"
                  >
                    {format}
                  </span>
                )
              )}
            </div>
            <p className="text-center text-sm text-emerald-300/60 mt-4">
              Arquivos até 4GB (vídeo) e 2GB (áudio)
            </p>
          </div>

          {/* Footer Info */}
          <div className="mt-12 text-center text-sm text-emerald-300/60">
            <p>
              Desenvolvido com ❤️ pela equipe Kronos | Todos os arquivos são processados com segurança
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
