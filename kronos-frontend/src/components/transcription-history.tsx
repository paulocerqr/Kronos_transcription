import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { FileText, Download, Calendar, User, ArrowLeft, Search, Play } from 'lucide-react';
import { Badge } from './ui/badge';
import { buildApiUrl } from '../config/api';

interface Transcription {
  id: number;
  text: string;
  textWithSpeakers?: string;
  numberOfSpeakers?: number;
  hasDiarization: boolean;
  createdAt: string;
  audio: {
    id: number;
    filename: string;
  } | null;
  video: {
    id: number;
    filename: string;
    hash: string;
  } | null;
}

interface HistoryResponse {
  success: boolean;
  message: string;
  data: Transcription[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface TranscriptionHistoryProps {
  onBack?: () => void;
  onOpenPlayer?: (transcriptionId: number) => void;
}

export function TranscriptionHistory({ onBack, onOpenPlayer }: TranscriptionHistoryProps) {
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState(''); // Estado separado para o input
  const [isSearching, setIsSearching] = useState(false); // Indicador de busca ativa
  const [selectedTranscription, setSelectedTranscription] = useState<Transcription | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null); // Ref para manter o foco
  const [shouldKeepFocus, setShouldKeepFocus] = useState(false); // Flag para controlar o foco

  // Debounce para a busca - espera 500ms após o usuário parar de digitar
  useEffect(() => {
    if (searchInput !== search) {
      setIsSearching(true);
      setShouldKeepFocus(true); // Marcar que deve manter o foco após a busca
    }
    
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1); // Resetar para primeira página ao buscar
      setIsSearching(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    loadHistory();
  }, [page, search]);

  // Restaurar foco após o carregamento se necessário
  useEffect(() => {
    if (!loading && shouldKeepFocus && searchInputRef.current) {
      searchInputRef.current.focus();
      setShouldKeepFocus(false);
    }
  }, [loading, shouldKeepFocus]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
      const response = await fetch(
        buildApiUrl(`/api/transcricoes/historico?page=${page}&limit=10${searchParam}`)
      );
      const data: HistoryResponse = await response.json();
      
      if (data.success) {
        setTranscriptions(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setSearchInput(value); // Atualiza apenas o input, o debounce cuida do resto
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDownloadPDF = async (id: number) => {
    try {
      const response = await fetch(buildApiUrl(`/api/transcricoes/${id}/download-pdf`));
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transcricao_${id}_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Erro ao baixar PDF:', error);
    }
  };

  // View details modal
  if (selectedTranscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-800 via-green-900 to-teal-900 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <Button
              variant="ghost"
              className="mb-4 text-emerald-200 hover:text-emerald-100"
              onClick={() => setSelectedTranscription(null)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para lista
            </Button>

            <Card className="shadow-2xl">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-2xl mb-2">
                      {selectedTranscription.video?.filename || selectedTranscription.audio?.filename || 'Transcrição'}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {formatDate(selectedTranscription.createdAt)}
                      </div>
                      {selectedTranscription.hasDiarization && selectedTranscription.numberOfSpeakers && (
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          {selectedTranscription.numberOfSpeakers} interlocutores
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <Button
                    size="sm"
                    onClick={() => handleDownloadPDF(selectedTranscription.id)}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    PDF
                  </Button>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {selectedTranscription.textWithSpeakers || selectedTranscription.text}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Main history list view
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-emerald-800 via-green-900 to-teal-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-emerald-300 mx-auto mb-4"></div>
          <p className="text-emerald-200 text-lg">A carregar histórico...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-800 via-green-900 to-teal-900 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              {onBack && (
                <Button
                  variant="ghost"
                  className="text-emerald-200 hover:text-emerald-100"
                  onClick={onBack}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>
              )}
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent">
                Histórico de Transcrições
              </h1>
              <div className="w-24" />
            </div>

            {/* Search */}
            <div className="flex items-center gap-4 mb-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-emerald-300/50" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Buscar por nome ou conteúdo..."
                  value={searchInput}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-md bg-white/10 border border-emerald-400/30 text-white placeholder:text-emerald-200/50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {isSearching && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin h-4 w-4 border-2 border-emerald-300 border-t-transparent rounded-full"></div>
                  </div>
                )}
              </div>
              <Badge variant="outline" className="text-emerald-200 border-emerald-400/30">
                {total} {total === 1 ? 'transcrição' : 'transcrições'}
              </Badge>
            </div>
          </div>

          {/* Empty state */}
          {transcriptions.length === 0 && !loading && (
            <Card className="shadow-xl">
              <CardContent className="pt-12 pb-12 text-center">
                <FileText className="h-20 w-20 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-xl font-semibold mb-2">Nenhuma transcrição encontrada</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  {searchInput 
                    ? 'Tente pesquisar com outros termos' 
                    : 'Faça o upload de um vídeo ou áudio para começar'}
                </p>
                {searchInput && (
                  <Button variant="outline" onClick={() => {
                    setSearchInput('');
                    setSearch('');
                    setShouldKeepFocus(false);
                  }}>
                    Limpar busca
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Transcriptions list */}
          <div className="space-y-4">
            {transcriptions.map((trans) => (
              <Card key={trans.id} className="hover:shadow-2xl transition-all duration-300 border-emerald-400/20">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg mb-2 truncate">
                        <FileText className="h-5 w-5 inline mr-2 text-emerald-600" />
                        {trans.video?.filename || trans.audio?.filename || `Transcrição #${trans.id}`}
                      </CardTitle>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {formatDate(trans.createdAt)}
                        </div>
                        {trans.hasDiarization && trans.numberOfSpeakers && (
                          <div className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            {trans.numberOfSpeakers} {trans.numberOfSpeakers === 1 ? 'interlocutor' : 'interlocutores'}
                          </div>
                        )}
                        {trans.hasDiarization && (
                          <Badge variant="secondary" className="text-xs">
                            Com identificação de speakers
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 shrink-0">
                      {onOpenPlayer && (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => onOpenPlayer(trans.id)}
                          className="bg-purple-600 hover:bg-purple-700"
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Player
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadPDF(trans.id)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        PDF
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setSelectedTranscription(trans)}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        Ver detalhes
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {trans.textWithSpeakers || trans.text}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-8">
              <Button
                variant="outline"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="border-emerald-400/30 text-emerald-200 hover:bg-emerald-800/50"
              >
                Anterior
              </Button>
              
              <div className="flex items-center gap-2">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={page === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPage(pageNum)}
                      className={page === pageNum 
                        ? "bg-emerald-600 hover:bg-emerald-700" 
                        : "border-emerald-400/30 text-emerald-200 hover:bg-emerald-800/50"
                      }
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                variant="outline"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="border-emerald-400/30 text-emerald-200 hover:bg-emerald-800/50"
              >
                Próxima
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
