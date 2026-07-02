-- Atualizar vídeos sem filename com um nome padrão baseado no hash
UPDATE video 
SET filename = CONCAT('video_', SUBSTRING(hash, 1, 8), '.mp4')
WHERE filename IS NULL OR filename = '';

-- Atualizar áudios sem filename com um nome padrão baseado no hash do vídeo relacionado
UPDATE audio a
SET filename = CONCAT('audio_', SUBSTRING(v.hash, 1, 8), '.mp3')
FROM video v
WHERE a.id_video = v.id_video
  AND (a.filename IS NULL OR a.filename = '');
