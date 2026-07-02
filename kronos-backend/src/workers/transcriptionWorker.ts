import { transcriptionQueue, TranscriptionJobData } from '../queue/transcriptionQueue';
import { transcriptionCache } from '../service/cache/transcriptionCache';
import { audioService } from '../service/audio/audioService';
import { audioPreprocessingService } from '../service/audio/audioPreprocessingService';
import { transcricaoService } from '../service/transcricao/transcricaoService';
import { AudioController } from '../controller/audio/audioContoller';
import { progressService } from '../service/websocket/progressService';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const audioController = new AudioController();

/**
 * Worker para processar transcrições (pipeline completo)
 */
transcriptionQueue.process(async (job) => {
  const { videoId, filePath, originalFilename, fileHash } = job.data;
  
  progressService.updateProgress({
    videoId,
    stage: 'upload',
    progress: 10,
    message: 'Upload concluído, iniciando processamento...',
  });

  try {
    const cachedTranscription = await transcriptionCache.get(fileHash);
    
    if (cachedTranscription) {
      progressService.updateProgress({
        videoId,
        stage: 'extraction',
        progress: 50,
        message: 'Transcrição encontrada em cache!',
      });
      
      const isAudioFile = audioController.isAudioFile(originalFilename);
      let audioPath: string;
      
      if (isAudioFile) {
        audioPath = filePath;
      } else {
        audioPath = await audioController.extrairAudio(filePath, fileHash);
      }
      
      // Capturar duração do áudio
      const duration = await audioPreprocessingService.getAudioDuration(audioPath);
      
      // Extrair nome do arquivo de áudio
      const audioFilename = path.basename(audioPath);
      
      const audio = await audioController.criarAudio({
        idVideo: videoId,
        hash: fileHash,
        formato: cachedTranscription.metadata.formato,
        filename: audioFilename,
        tempo: Math.round(duration).toString()
      });
      
      await transcricaoService.createTranscricaoFromCache({
        idAudio: audio.idAudio,
        textoTranscricao: cachedTranscription.texto,
        textoComInterlocutores: cachedTranscription.textoComInterlocutores,
        numeroInterlocutores: cachedTranscription.numeroInterlocutores,
        temDiarizacao: cachedTranscription.temDiarizacao,
        sumario: cachedTranscription.sumario || 'Recuperado do cache'
      });
      
      progressService.updateProgress({
        videoId,
        stage: 'complete',
        progress: 100,
        message: 'Transcrição recuperada do cache com sucesso!',
      });
      
      // Deletar apenas o arquivo original do upload (se for vídeo)
      if (audioPath !== filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      
      // ✅ NÃO DELETAR audioPath!
      // Este arquivo precisa ficar para o player reproduzir!
      
      return;
    }
    
    progressService.updateProgress({
      videoId,
      stage: 'extraction',
      progress: 20,
      message: 'Extraindo áudio do arquivo...',
      eta: 180
    });
    
    const isAudioFile = audioController.isAudioFile(originalFilename);
    let audioPath: string;
    
    if (isAudioFile) {
      audioPath = filePath;
    } else {
      audioPath = await audioController.extrairAudio(filePath, fileHash);
    }
    
    progressService.updateProgress({
      videoId,
      stage: 'preprocessing',
      progress: 35,
      message: 'Pré-processando áudio...',
      eta: 150
    });
    
    const validation = await audioPreprocessingService.validateAudioFormat(audioPath);
    
    const processedAudioPath = await audioPreprocessingService.quickProcess(audioPath);
    
    // Capturar duração do áudio processado
    const duration = await audioPreprocessingService.getAudioDuration(processedAudioPath);
    
    progressService.updateProgress({
      videoId,
      stage: 'preprocessing',
      progress: 50,
      message: 'Áudio otimizado, preparando para transcrição...',
      eta: 120
    });
    
    // Extrair nome do arquivo de áudio processado
    const audioFilename = path.basename(processedAudioPath);
    
    const audio = await audioController.criarAudio({
      idVideo: videoId,
      hash: fileHash, // Usar hash do arquivo original para consistência
      formato: 'mp3',
      filename: audioFilename,
      tempo: Math.round(duration).toString()
    });
    
    progressService.updateProgress({
      videoId,
      stage: 'transcription',
      progress: 60,
      message: 'Enviando áudio para AssemblyAI...',
      eta: 90
    });
    
    const transcricao = await transcricaoService.createTranscricaoWithRealAssemblyAI(
      processedAudioPath,
      originalFilename,
      {
        idAudio: audio.idAudio,
        sumario: 'Processamento completo com worker assíncrono'
      }
    );
    
    progressService.updateProgress({
      videoId,
      stage: 'transcription',
      progress: 95,
      message: 'Salvando transcrição...',
      eta: 5
    });
    
    await transcriptionCache.set(fileHash, {
      hash: fileHash,
      texto: transcricao.textoTranscricao,
      textoComInterlocutores: transcricao.textoComInterlocutores,
      numeroInterlocutores: transcricao.numeroInterlocutores,
      temDiarizacao: transcricao.temDiarizacao,
      sumario: transcricao.sumario,
      dataProcessamento: new Date(),
      metadata: {
        formato: 'wav',
        preprocessed: true,
        tamanhoOriginal: fs.statSync(filePath).size
      }
    });
    
    // Deletar arquivo original do upload
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    
    // Deletar áudio extraído (se diferente do upload e do processado)
    if (audioPath !== filePath && audioPath !== processedAudioPath && fs.existsSync(audioPath)) {
      fs.unlinkSync(audioPath);
    }
    
    // ✅ NÃO DELETAR processedAudioPath!
    // Este arquivo precisa ficar para o player reproduzir!
    
    progressService.updateProgress({
      videoId,
      stage: 'complete',
      progress: 100,
      message: 'Transcrição concluída com sucesso!',
    });
    
  } catch (error) {
    console.error('═══════════════════════════════════════════════════════');
    console.error(`❌ [Worker Transcription] Job ${job.id} FALHOU:`);
    console.error(error);
    console.error('═══════════════════════════════════════════════════════');
    
    progressService.updateProgress({
      videoId,
      stage: 'error',
      progress: 0,
      message: `Erro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
    });
    
    throw error;
  }
});

