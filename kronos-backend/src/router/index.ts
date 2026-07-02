import express from 'express';
import { ExtrairAudioController } from '../controller/audio/extrairAudioController';
import { VideoController } from '../controller/video/videoController';
import { AudioController } from '../controller/audio/audioContoller';
import { TranscricaoController } from '../controller/transcricao/trancricaoController';
import { RecordedAudioController } from '../controller/Assembly/recordedAudio';
import { QueueController } from '../controller/queue/queueController';
import upload from '../middleware/upload';
import { uploadLimiter, hashCheckLimiter, downloadLimiter } from '../config/rateLimiter';
import { validateFileSize, validateFileFormat } from '../middleware/fileValidation';

const router = express.Router();
const extrairAudioController = new ExtrairAudioController();
const videoController = new VideoController();
const audioController = new AudioController();
const transcricaoController = new TranscricaoController();
const recordedAudioController = new RecordedAudioController();
const queueController = new QueueController();

router.get('/', (req, res) => {
  res.json({ 
    message: 'Kronos API is running!',
    version: '2.0.0 - Refatorado ✨',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      videos: {
        list: 'GET /api/videos',
        upload: 'POST /api/videos/upload',
        findByHash: 'GET /api/videos/hash/:hash',
        checkDuplicate: 'GET /api/videos/check-duplicate/:hash',
        status: 'GET /api/videos/:videoId/status'
      },
      audios: {
        list: 'GET /api/audios',
        listDatabase: 'GET /api/audios/database',
        findById: 'GET /api/audios/:id',
        delete: 'DELETE /api/audios/:id',
        upload: 'POST /api/audios/upload',
      },
      transcricoes: {
        list: 'GET /api/transcricoes',
        findById: 'GET /api/transcricoes/:id',
        create: 'POST /api/transcricoes',
        update: 'PUT /api/transcricoes/:id',
        delete: 'DELETE /api/transcricoes/:id'
      },
      assembly: {
        processAudio: 'POST /api/assembly/audio',
        checkStatus: 'GET /api/assembly/status/:hash'
      }
    }
  });
});

router.get('/health', (req, res) => {
  res.json({ 
    status: 'OK',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

router.get('/api/videos', videoController.listarVideos.bind(videoController));
router.get('/api/videos/hash/:hash', videoController.buscarPorHash.bind(videoController));
router.get('/api/videos/check-duplicate/:hash', hashCheckLimiter, videoController.verificarHashDuplicado.bind(videoController)); // 🔍 Nova rota com rate limit
router.post('/api/videos/upload', uploadLimiter, upload.single('video'), validateFileSize, validateFileFormat, videoController.uploadVideo.bind(videoController));
router.get('/api/videos/:videoId/status', videoController.verificarStatus.bind(videoController));

router.use('/api/users', (req, res) => {
  res.json({ message: 'Users endpoint - Coming soon!' });
});

router.get('/api/audios', audioController.listarAudios.bind(audioController));
router.get('/api/audios/database', audioController.listAllAudios.bind(audioController));
router.get('/api/audios/:id', audioController.buscarAudioPorId.bind(audioController));
router.delete('/api/audios/:id', audioController.deletarAudio.bind(audioController));
router.post('/api/audios/upload', uploadLimiter, upload.single('audio'), validateFileSize, validateFileFormat, recordedAudioController.receberAudioGravado.bind(recordedAudioController));

router.get('/api/transcricoes', transcricaoController.listarTranscricoes.bind(transcricaoController));
router.get('/api/transcricoes/historico', transcricaoController.getHistorico.bind(transcricaoController));
router.get('/api/transcricoes/:id', transcricaoController.buscarTranscricaoPorId.bind(transcricaoController));
router.get('/api/transcricoes/:id/player', transcricaoController.getPlayerData.bind(transcricaoController));
router.get('/api/uploads/check/:filename', transcricaoController.checkUpload.bind(transcricaoController));
router.get('/api/transcricoes/:id/download-pdf', downloadLimiter, transcricaoController.baixarPDFTranscricao.bind(transcricaoController));
router.get('/api/transcricoes/:id/download-audio', downloadLimiter, transcricaoController.downloadAudio.bind(transcricaoController));
router.post('/api/transcricoes', transcricaoController.criarTranscricao.bind(transcricaoController));
router.put('/api/transcricoes/:id', transcricaoController.atualizarTranscricao.bind(transcricaoController));
router.delete('/api/transcricoes/:id', transcricaoController.deletarTranscricao.bind(transcricaoController));

router.post('/api/assembly/audio', recordedAudioController.processarGravacaoAudio.bind(recordedAudioController));
router.get('/api/assembly/status/:hash', recordedAudioController.verificarStatusGravacao.bind(recordedAudioController));

router.get('/api/queue/stats', queueController.getStats.bind(queueController));
router.get('/api/queue/overview', queueController.getOverview.bind(queueController));

export default router;