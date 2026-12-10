import { reactive, watch } from 'vue';
import { readLocalSettings, writeLocalSettings } from '../lib/localSettings.js';

export function useLocalSettings() {
  let storage;
  try { storage = window.localStorage; } catch { /* Private or restricted browsing. */ }

  // Earlier saved preferences continue to work after a Netlify deployment.
  const settings = reactive(readLocalSettings(storage));

  // Persist address and UI preferences locally. Opt-in search is handled separately.
  watch(settings, () => {
    writeLocalSettings(storage, settings);
  }, { deep: true });

  return settings;
}
