import { API_CONFIG, buildApiUrl } from '../config/api';

export async function calculateHash(file: File): Promise<string> {
  try {
    if (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function') {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return await generateAlternativeHash(file);
  } catch (e) {
    return await generateAlternativeHash(file);
  }
}

async function generateAlternativeHash(file: File): Promise<string> {
  try {
    const chunkSize = Math.min(64 * 1024, file.size);
    const buffer = await file.slice(0, chunkSize).arrayBuffer();
    const array = new Uint8Array(buffer);

    const fileName = file.name || 'unknown';
    const fileSize = file.size.toString();
    const lastModified = file.lastModified?.toString() || '0';

    let contentHash = 0;
    for (let i = 0; i < array.length; i++) {
      contentHash = (contentHash * 31 + array[i]) | 0;
    }

    const combined = `${fileName}_${fileSize}_${lastModified}_${Math.abs(contentHash)}`;

    let h = 0;
    for (let i = 0; i < combined.length; i++) {
      h = (h * 31 + combined.charCodeAt(i)) | 0;
    }

    return Math.abs(h).toString(16).padStart(8, '0') + '_' + Math.abs(contentHash).toString(16).padStart(8, '0');
  } catch (e) {
    return `fallback_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9]/g, '')}_${file.size}`;
  }
}

export async function extractAudio(file: File, onProgress: (p: number) => void): Promise<Blob> {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const { fetchFile } = await import('@ffmpeg/util');
  const ffmpeg = new FFmpeg();
  ffmpeg.on('progress', ({ progress }: { progress: number }) => onProgress(Math.round(progress * 100)));
  await ffmpeg.load({ coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.js', wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.wasm' });
  await ffmpeg.writeFile('input.mp4', await fetchFile(file));
  await ffmpeg.exec(['-i', 'input.mp4', '-vn', '-acodec', 'libmp3lame', '-q:a', '2', 'output.mp3']);
  const data = await ffmpeg.readFile('output.mp3');
  return new Blob([new Uint8Array(data)], { type: 'audio/mp3' });
}

export async function checkForDuplicate(hash: string): Promise<{
  isDuplicate: boolean;
  hasTranscription: boolean;
  transcription?: string;
  transcriptionWithSpeakers?: string;
  numberOfSpeakers?: number;
  hasDiarization?: boolean;
  transcriptionId?: number;
  message?: string;
}> {
  const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.CHECK_DUPLICATE(hash)));
  if (!response.ok) {
    const text = await response.text().catch(() => null);
    console.error('checkForDuplicate: non-ok response', response.status, text);
    throw new Error(`Falha na verificação de duplicata: ${response.status} ${text || ''}`);
  }
  const data = await response.json();
  if (data.success && data.data.isDuplicate) {
    return {
      isDuplicate: true,
      hasTranscription: data.data.hasTranscription,
      transcription: data.data.video?.transcricao?.texto,
      transcriptionWithSpeakers: data.data.video?.transcricao?.textoComInterlocutores,
      numberOfSpeakers: data.data.video?.transcricao?.numeroInterlocutores,
      hasDiarization: data.data.video?.transcricao?.temDiarizacao,
      transcriptionId: data.data.video?.transcricao?.id,
      message: data.message,
    };
  }
  return { isDuplicate: false, hasTranscription: false, message: 'Arquivo novo - pode prosseguir' };
}

export async function uploadForTranscription(videoFile: File, hash: string, filename: string): Promise<{
  transcription: string;
  transcriptionWithSpeakers?: string;
  numberOfSpeakers?: number;
  hasDiarization?: boolean;
  transcriptionId?: number;
  videoId?: number;
  isExisting?: boolean;
  message?: string;
}> {
  const formData = new FormData();
  formData.append('video', videoFile);
  formData.append('hash', hash);
  formData.append('filename', filename);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4 * 60 * 60 * 1000);

  const uploadResponse = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.UPLOAD), { method: 'POST', body: formData, signal: controller.signal });
  clearTimeout(timeoutId);

  if (!uploadResponse.ok) {
    let bodyText: string | null = null;
    try { bodyText = await uploadResponse.text(); } catch (e) { bodyText = null; }
    let parsedMsg = bodyText;
    try { const parsed = JSON.parse(bodyText || 'null'); parsedMsg = parsed?.message || JSON.stringify(parsed); } catch (e) { }
    console.error('uploadForTranscription: upload failed', uploadResponse.status, parsedMsg);
    throw new Error(`Falha no upload do vídeo: ${uploadResponse.status} ${parsedMsg || ''}`);
  }

  const uploadData = await uploadResponse.json();
  const videoId = uploadData.data.video.id;

  if (uploadData.data.isExisting && uploadData.data.video.audio?.transcricao) {
    return {
      transcription: uploadData.data.video.audio.transcricao.texto,
      transcriptionWithSpeakers: uploadData.data.video.audio.transcricao.textoComInterlocutores,
      numberOfSpeakers: uploadData.data.video.audio.transcricao.numeroInterlocutores,
      hasDiarization: uploadData.data.video.audio.transcricao.temDiarizacao,
      transcriptionId: uploadData.data.video.audio.transcricao.id,
      videoId,
      isExisting: true,
      message: uploadData.message,
    };
  }

  return { transcription: '', videoId, isExisting: uploadData.data.isExisting || false, message: uploadData.message || 'Processamento iniciado' };
}

async function pollForTranscription(videoId: number, maxAttempts = 720, interval = 20000) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.VIDEO_STATUS(videoId)));
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.status.completed && data.data.audio?.transcricao) {
          return {
            transcription: data.data.audio.transcricao.texto,
            transcriptionWithSpeakers: data.data.audio.transcricao.textoComInterlocutores,
            numberOfSpeakers: data.data.audio.transcricao.numeroInterlocutores,
            hasDiarization: data.data.audio.transcricao.temDiarizacao,
            transcriptionId: data.data.audio.transcricao.id,
            videoId,
          };
        }
      } else {
        const txt = await response.text().catch(() => null);
        console.warn('pollForTranscription: non-ok response', response.status, txt);
      }
    } catch (e) {
      console.warn(`Polling attempt ${attempt + 1} failed:`, e);
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  throw new Error('Timeout: A transcrição ultrapassou o limite');
}

export async function getTranscriptionResult(videoId: number) {
  try {
    const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.VIDEO_STATUS(videoId)));
    if (response.ok) {
      const data = await response.json();
      if (data.success && data.data.status.completed && data.data.audio?.transcricao) {
        return {
          transcription: data.data.audio.transcricao.texto,
          transcriptionWithSpeakers: data.data.audio.transcricao.textoComInterlocutores,
          numberOfSpeakers: data.data.audio.transcricao.numeroInterlocutores,
          hasDiarization: data.data.audio.transcricao.temDiarizacao,
          transcriptionId: data.data.audio.transcricao.id,
          videoId,
          isCompleted: true,
        };
      }
    } else {
      const txt = await response.text().catch(() => null);
      console.warn('getTranscriptionResult: non-ok response', response.status, txt);
    }
    return { videoId, isCompleted: false };
  } catch (e) {
    console.error('Erro ao buscar resultado da transcrição:', e);
    return { videoId, isCompleted: false };
  }
}
