<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { X, Gauge, Camera, Settings2 } from 'lucide-vue-next';
import HelpTip from './HelpTip.vue';
import { formatBytes, estimateSizeBytes, UPLOAD_LIMIT_OPTIONS } from '../lib/media.js';

const props = defineProps({
  open: Boolean,
  settings: { type: Object, required: true },
  cameras: { type: Array, default: () => [] },
  recording: Boolean,
  effectiveKbps: { type: Number, required: true },
});
const emit = defineEmits(['close', 'apply', 'remember-change']);
const estSize = computed(() => formatBytes(estimateSizeBytes(props.settings.targetMinutes * 60, props.effectiveKbps * 1000, props.settings.microphone)));
function handleKey(e) { if (props.open && e.key === 'Escape') emit('close'); }
onMounted(() => document.addEventListener('keydown', handleKey));
onBeforeUnmount(() => document.removeEventListener('keydown', handleKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex justify-end">
      <button type="button" class="absolute inset-0 bg-black/70 backdrop-blur-[3px]" aria-label="Close settings" @click="emit('close')" />
      <aside class="settings-safe-panel relative flex h-full w-full max-w-md flex-col border-l border-edge bg-panel shadow-soft" role="dialog" aria-modal="true" aria-label="Recording settings">
        <div class="shrink-0 flex items-center gap-2.5 border-b border-edge px-4 py-3.5">
          <Settings2 :size="20" class="text-mint" />
          <div class="flex-1"><h2 class="text-base font-bold text-white">Capture settings</h2><p class="text-xs text-slate-400">Preferences saved on this device</p></div>
          <button type="button" class="icon-button" aria-label="Close settings" @click="emit('close')"><X :size="19" /></button>
        </div>

        <div class="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 pb-10">
          <section class="space-y-3">
            <div class="flex items-center gap-2 text-slate-200 font-semibold text-sm"><Gauge :size="17" class="text-mint" /> Recording quality <HelpTip label="How the recording size estimate works" message="Auto mode picks a bitrate based on your planned duration. It does not stop or truncate a recording at the selected upload size. Actual size may differ because mobile encoders can ignore bitrate requests. Oversized completed recordings can be compressed in one pass." /></div>
            <label class="field">Maximum upload size
              <select v-model.number="settings.uploadLimitMB" :disabled="recording">
                <option v-for="size in UPLOAD_LIMIT_OPTIONS" :key="size" :value="size">{{ size }} MB</option>
              </select>
              <span class="font-normal text-slate-500">Used for recording estimates and compression.</span>
            </label>
            <div class="grid grid-cols-2 gap-2">
              <label class="field col-span-2">Bitrate mode
                <select v-model="settings.mode" :disabled="recording">
                  <option value="auto">Auto by planned length</option>
                  <option value="custom">Manual bitrate</option>
                </select>
              </label>
              <label v-if="settings.mode === 'auto'" class="field col-span-2">Planned recording length (quality target)
                <select v-model.number="settings.targetMinutes" :disabled="recording">
                  <option :value="2">2 minutes · higher quality</option>
                  <option :value="5">5 minutes · balanced</option>
                  <option :value="10">10 minutes · compact</option>
                  <option :value="15">15 minutes · smaller files</option>
                  <option :value="20">20 minutes · very compact</option>
                  <option :value="30">30 minutes · lowest quality</option>
                </select>
              </label>
              <label v-else class="field col-span-2">Video bitrate · {{ settings.manualKbps }} kbps
                <input v-model.number="settings.manualKbps" type="range" min="160" max="6000" step="40" :disabled="recording" class="w-full accent-emerald-400" />
              </label>
            </div>
            <div class="rounded-xl border border-mint/20 bg-mint/5 px-3 py-2.5 text-xs text-slate-300">
              <p class="font-medium text-white">~{{ estSize }} / {{ settings.targetMinutes }} min <span class="text-slate-400">· {{ effectiveKbps }} kbps</span></p>
            </div>
          </section>

          <div class="h-px bg-edge" />
          <section class="space-y-3">
            <div class="flex items-center gap-2 text-slate-200 font-semibold text-sm"><Camera :size="17" class="text-mint" /> Camera and audio <HelpTip label="Camera permission and settings" message="Camera and microphone permissions belong to your browser. Settings apply when the camera restarts. Camera-state remembering is optional; iPhone Safari may still ask you to tap the preview." /></div>
            <label class="field">Camera
              <select v-model="settings.cameraId" :disabled="recording">
                <option value="">Prefer rear camera</option>
                <option v-for="(camera, index) in cameras" :key="camera.deviceId || index" :value="camera.deviceId">{{ camera.label || `Camera ${index + 1}` }}</option>
              </select>
            </label>
            <div class="grid grid-cols-2 gap-2.5">
              <label class="field">Camera resolution
                <select v-model="settings.resolution" :disabled="recording">
                  <option value="1920x1080">1080p</option><option value="1280x720">720p</option>
                  <option value="854x480">480p</option><option value="640x360">360p</option>
                </select>
              </label>
              <label class="field">Frame rate
                <select v-model.number="settings.fps" :disabled="recording">
                  <option :value="30">30 FPS</option><option :value="24">24 FPS</option><option :value="20">20 FPS</option><option :value="15">15 FPS</option>
                </select>
              </label>
            </div>
            <label class="flex items-center justify-between gap-2.5 rounded-xl border border-edge px-3 py-2.5 text-sm text-slate-300">
              Record microphone audio
              <input v-model="settings.microphone" type="checkbox" :disabled="recording" role="switch" class="settings-switch" />
            </label>
            <!-- Privacy opt-in is independent of browser camera permission. -->
            <label class="flex items-center justify-between gap-3 rounded-xl border border-edge px-3 py-3 text-sm text-slate-300">
              <span class="min-w-0">
                <span class="block font-medium text-white">Remember camera state</span>
                <span class="block mt-1 text-xs text-slate-400">{{ settings.rememberCameraState ? 'Restores your last camera ON/OFF choice on this device.' : 'Always starts with the camera off on a new visit.' }}</span>
              </span>
              <input type="checkbox" role="switch" class="settings-switch" :checked="settings.rememberCameraState" @change="emit('remember-change', $event.target.checked)" />
            </label>
            <slot name="live-controls" />

          </section>

          <div class="h-px bg-edge" />
          <!-- Address searches are optional; manual entry always remains available. -->
          <section class="space-y-3">
            <h3 class="text-sm font-semibold text-white">Address and location</h3>
            <label class="flex items-center justify-between gap-3 rounded-xl border border-edge px-3 py-3 text-sm text-slate-300">
              <span class="min-w-0">
                <span class="block font-medium text-white">Address autocomplete</span>
                <span class="block mt-1 text-xs text-slate-400">Suggest Tennessee street addresses and fill all four location fields with one tap. Typed address searches are sent to Geoapify.</span>
              </span>
              <input v-model="settings.addressAutocomplete" type="checkbox" role="switch" class="settings-switch" />
            </label>
          </section>
          <div class="h-px bg-edge" />
          <section class="space-y-2">
            <div class="flex items-center gap-2"><h3 class="text-sm font-semibold text-white">Video compression</h3><HelpTip label="Single-pass video compression" message="This sets the maximum resolution, not a fixed output. The compressor automatically lowers resolution and frame rate for longer videos to target below the selected upload size in one pass. Keep the app open; converting a large video usually takes roughly as long as playing it. Strict size cannot be guaranteed if the browser ignores the bitrate." /></div>
            <label class="field">Maximum output resolution
              <select v-model="settings.convertResolution" :disabled="recording">
                <option value="1280x720">720p</option><option value="854x480">480p</option>
                <option value="640x360">360p</option><option value="426x240">240p</option>
              </select>
            </label>

          </section>
        </div>
        <div class="shrink-0 border-t border-edge bg-panel p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button type="button" class="button-primary w-full" @click="emit('apply')">Done</button>
          <p v-if="recording" class="text-center text-xs text-slate-400 mt-2">Finish recording or processing to change quality settings.</p>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
