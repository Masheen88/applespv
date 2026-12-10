/** Shared decimal upload limits and browser-independent media helpers. */
export const UPLOAD_LIMIT_OPTIONS = Object.freeze([30, 40, 50, 60, 70, 80, 90]);
export const DEFAULT_UPLOAD_LIMIT_MB = 90;

// Validate stored settings and use decimal MB to match typical upload services.
export function normalizeUploadLimitMB(value) {
  return UPLOAD_LIMIT_OPTIONS.includes(value) ? value : DEFAULT_UPLOAD_LIMIT_MB;
}
export function uploadLimitBytes(value = DEFAULT_UPLOAD_LIMIT_MB) {
  return normalizeUploadLimitMB(value) * 1_000_000;
}
export const LIMIT_BYTES = uploadLimitBytes(); // Default only; active jobs use the selected limit.
export const AUTO_BITRATE_BUDGET_BYTES = Math.floor(LIMIT_BYTES * 0.88);
export const AUDIO_BPS = 64_000;

export function formatBytes(value = 0) {
  const bytes = Math.max(0, Number(value) || 0);
  if (bytes < 1000) return `${Math.round(bytes)} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// We request a conservative average bitrate for the desired clip length.
// Browser encoders may ignore the requested bitrate; live measured bytes are authoritative.
export function suggestedVideoBitrate(minutes, audioEnabled = true, limitMB = DEFAULT_UPLOAD_LIMIT_MB) {
  const seconds = Math.max(1, Number(minutes) || 5) * 60;
  // Auto mode chooses a starting bitrate that should land below the selected limit when the
  // user records for roughly the planned duration. It is NOT a recording cap.
  const budgetBps = (Math.floor(uploadLimitBytes(limitMB) * 0.88) * 8) / seconds;
  return Math.round(clamp(budgetBps - (audioEnabled ? AUDIO_BPS : 0), 160_000, 6_000_000));
}

export function estimateSizeBytes(seconds, videoBps, audioEnabled = true) {
  return Math.round((Math.max(0, seconds) * (videoBps + (audioEnabled ? AUDIO_BPS : 0))) / 8);
}

export function estimatedMinutes(videoBps, audioEnabled = true, limitMB = DEFAULT_UPLOAD_LIMIT_MB) {
  // Informational only: this estimates when the encoded capture would reach
  // the selected output target. Recording continues normally past this point.
  return Math.max(0, (uploadLimitBytes(limitMB) * 8) / (videoBps + (audioEnabled ? AUDIO_BPS : 0)) / 60);
}

export function pickRecordingMime(isSupported = () => false) {
  // MP4 is preferred for services such as GorillaDesk, but not all mobile
  // browsers implement MP4 encoding. A filename extension never converts a codec.
  const options = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return options.find((mime) => {
    try { return isSupported(mime); } catch { return false; }
  }) || '';
}

export function preferredMime() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  return pickRecordingMime((mime) => MediaRecorder.isTypeSupported(mime));
}

export function extensionForMime(mime = '') {
  if (/mp4/i.test(mime)) return 'mp4';
  if (/webm/i.test(mime)) return 'webm';
  if (/quicktime/i.test(mime)) return 'mov';
  return 'video'; // Do not pretend an unknown encoding is MP4.
}

export function scaledDimensions(width, height, maxWidth, maxHeight) {
  const scale = Math.min(1, maxWidth / Math.max(1, width), maxHeight / Math.max(1, height));
  // Even output dimensions are safest with hardware H.264 encoders.
  return {
    width: Math.max(2, Math.floor(width * scale / 2) * 2),
    height: Math.max(2, Math.floor(height * scale / 2) * 2),
  };
}

export function safeFileName(label = 'capture') {
  return String(label).trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'capture';
}

export function readVideoMetadata(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const timeoutId = setTimeout(() => { clean(); reject(new Error('Video details took too long to load. Try another file or browser.')); }, 20_000);
    const clean = () => {
      clearTimeout(timeoutId);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const result = {
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth,
        height: video.videoHeight,
      };
      clean();
      resolve(result);
    };
    video.onerror = () => { clean(); reject(new Error('Unable to read this video. Try an MP4 or MOV supported by your browser.')); };
    video.src = url;
  });
}
