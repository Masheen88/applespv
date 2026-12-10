import { DEFAULT_UPLOAD_LIMIT_MB, normalizeUploadLimitMB } from './media.js';

// Keep persisted preferences separate from Vue so storage behavior can be tested
// without a browser, and old app settings can migrate safely.
export const SETTINGS_KEY = 'spv-capture-v2';

export const DEFAULT_SETTINGS = {
  uploadLimitMB: DEFAULT_UPLOAD_LIMIT_MB,
  targetMinutes: 5,
  resolution: '1280x720',
  fps: 30,
  cameraId: '',
  // Camera state is opt-in; old automatic ON values do not constitute consent.
  rememberCameraState: false,
  autoOpenCamera: false,
  microphone: true,
  mode: 'auto', // auto or custom bitrate
  manualKbps: 1200,
  convertResolution: '1280x720',
  dark: true,
  // Address searches are opt-in because queries leave the device.
  addressAutocomplete: false,
  address: { street: '', city: '', region: '', postal: '', reference: '', notes: '' },
};

export function readLocalSettings(storage) {
  let saved = {};
  try {
    const raw = JSON.parse(storage?.getItem(SETTINGS_KEY) || '{}');
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) saved = raw;
  } catch { /* Storage may be disabled or contain invalid old data. */ }
  const address = saved.address && typeof saved.address === 'object' && !Array.isArray(saved.address)
    ? saved.address : {};

  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    // Do not interpret old non-boolean values as consent to auto-open.
    uploadLimitMB: normalizeUploadLimitMB(saved.uploadLimitMB),
    rememberCameraState: saved.rememberCameraState === true,
    autoOpenCamera: saved.rememberCameraState === true && saved.autoOpenCamera === true,
    addressAutocomplete: saved.addressAutocomplete === true,
    address: { ...DEFAULT_SETTINGS.address, ...address },
  };
}

export function writeLocalSettings(storage, settings) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify({
      ...settings,
      addressAutocomplete: settings.addressAutocomplete === true,
      uploadLimitMB: normalizeUploadLimitMB(settings.uploadLimitMB),
      rememberCameraState: settings.rememberCameraState === true,
      autoOpenCamera: settings.rememberCameraState === true && settings.autoOpenCamera === true,
    }));
    return !!storage;
  } catch { /* Browsers may block storage or run out of quota. */
    return false;
  }
}

// Enabling remembering captures the current camera state; disabling forgets it.
export function setRememberCameraState(settings, enabled, cameraRunning) {
  settings.rememberCameraState = enabled === true;
  settings.autoOpenCamera = settings.rememberCameraState && cameraRunning === true;
}

// A manually opened camera must not opt the technician into automatic startup.
export function rememberCameraChoice(settings, cameraRunning) {
  settings.autoOpenCamera = settings.rememberCameraState === true && cameraRunning === true;
}
