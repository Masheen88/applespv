<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { searchAddresses, applyAddressSelection } from '../lib/addressAutocomplete.js';
import { Check, Clipboard, ChevronDown, MapPin, Pencil, X } from 'lucide-vue-next';

const props = defineProps({ address: { type: Object, required: true }, autocompleteEnabled: Boolean });
const editing = ref(false);
const expanded = ref(false);
const copied = ref(false);
const suggestions = ref([]);
const streetInput = ref(null);
const addressSelected = ref(false);
const searchStatus = ref('');
const apiKey = import.meta.env.VITE_GEOAPIFY_API_KEY;
let timer;
let controller;
let generation = 0;

// Invalidate old requests when typing, closing the editor, or disabling search.
function clearSearch() {
  generation += 1;
  clearTimeout(timer);
  controller?.abort();
  controller = undefined;
  suggestions.value = [];
  searchStatus.value = '';
}

function onStreetInput(event) {
  const query = event.target.value;
  addressSelected.value = false;
  clearSearch();
  if (!props.autocompleteEnabled || query.trim().length < 4) return;
  if (!apiKey) {
    searchStatus.value = 'Address search is not configured. Enter the address manually.';
    return;
  }
  const requestGeneration = generation;
  searchStatus.value = 'Searching Tennessee addresses…';
  // Debounce typing to reduce requests and avoid stale results.
  timer = setTimeout(async () => {
    controller = new AbortController();
    try {
      const results = await searchAddresses(query, { apiKey, signal: controller.signal });
      if (generation !== requestGeneration) return;
      suggestions.value = results;
      searchStatus.value = results.length ? '' : 'No complete Tennessee address found. Try adding a city or ZIP, or enter manually.';
    } catch (error) {
      if (generation !== requestGeneration || error.name === 'AbortError') return;
      searchStatus.value = 'Address lookup unavailable. Enter the address manually.';
    }
  }, 500);
}

function selectAddress(suggestion) {
  // Only update location fields; keep notes and job reference untouched.
  applyAddressSelection(props.address, suggestion);
  clearSearch();
  addressSelected.value = true;
  // Dismiss the mobile keyboard only after the tap has populated every field.
  streetInput.value?.blur();
}

watch([editing, () => props.autocompleteEnabled], ([isEditing, enabled]) => {
  if (!isEditing || !enabled) {
    clearSearch();
    addressSelected.value = false;
  }
}, { flush: 'sync' });
onBeforeUnmount(clearSearch);

const headline = computed(() => props.address.street || 'No address entered');
const subline = computed(() => [props.address.city, props.address.region, props.address.postal].filter(Boolean).join(', ') || 'Tap Edit to add a location reference');
const fullText = computed(() => [
  props.address.street,
  [props.address.city, props.address.region, props.address.postal].filter(Boolean).join(', '),
  props.address.reference && `Reference: ${props.address.reference}`,
  props.address.notes && `Notes: ${props.address.notes}`,
].filter(Boolean).join('\n'));

async function copyAddress() {
  if (!fullText.value) return;
  try {
    await navigator.clipboard.writeText(fullText.value);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 1800);
  } catch { /* Copy requires HTTPS and a user gesture on some browsers. */ }
}
</script>

<template>
  <section class="card-surface address-card" aria-label="Address reference">
    <div class="flex items-start gap-2.5">
      <div class="rounded-xl bg-mint/10 p-2 text-mint shrink-0"><MapPin :size="18" /></div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="section-kicker">Address reference</span>
          <span v-if="address.reference" class="rounded-md border border-edge px-2 py-0.5 text-[11px] text-slate-300 truncate max-w-full">{{ address.reference }}</span>
        </div>
        <p class="truncate text-sm font-semibold text-white mt-1">{{ headline }}</p>
        <p class="truncate text-xs text-slate-400 mt-0.5">{{ subline }}</p>
      </div>
      <button class="icon-button" type="button" :disabled="!fullText" title="Copy address details" aria-label="Copy address details" @click="copyAddress">
        <Check v-if="copied" :size="17" class="text-mint" /><Clipboard v-else :size="17" />
      </button>
      <button class="icon-button" type="button" :aria-expanded="editing" aria-label="Edit address" title="Edit address" @click="editing = !editing; expanded = true">
        <X v-if="editing" :size="18" /><Pencil v-else :size="17" />
      </button>
    </div>

    <!-- No map: a single compact, always-visible reference beneath the camera. -->
    <div v-if="!editing && (address.notes || address.reference)" class="mt-2.5">
      <button class="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white" type="button" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? 'Hide details' : 'Show details' }} <ChevronDown :size="14" :class="expanded && 'rotate-180'" />
      </button>
      <p v-if="expanded && address.notes" class="mt-2 rounded-lg bg-white/[.035] p-2.5 text-xs text-slate-300 whitespace-pre-wrap break-words">{{ address.notes }}</p>
    </div>

    <form v-if="editing" class="grid grid-cols-2 gap-2.5 mt-3" @submit.prevent="editing = false">
      <div class="col-span-2 min-w-0 space-y-2">
        <label class="field">Street / location
          <input ref="streetInput" v-model="address.street" :placeholder="autocompleteEnabled ? 'Start typing a Tennessee address' : '123 Main St'" :autocomplete="autocompleteEnabled ? 'off' : 'street-address'" @input="onStreetInput" @keydown.esc.stop.prevent="clearSearch" />
        </label>
        <template v-if="autocompleteEnabled">
          <p v-if="addressSelected" role="status" class="flex items-center gap-1.5 text-xs text-mint"><Check :size="15" /> Address filled in. Review or tap Done.</p>
          <p v-if="searchStatus" role="status" class="text-xs text-slate-400">{{ searchStatus }}</p>
          <div v-if="suggestions.length" class="rounded-xl border border-edge bg-panel overflow-hidden" aria-label="Suggested Tennessee addresses">
            <button v-for="suggestion in suggestions" :key="suggestion.label" type="button" class="address-suggestion" @mousedown.prevent @click="selectAddress(suggestion)">
              <MapPin :size="16" class="shrink-0 text-mint" />
              <span class="min-w-0 flex-1 break-words">
                <span class="block font-semibold text-white">{{ suggestion.street }}</span>
                <span class="block mt-0.5 text-xs text-slate-400">{{ suggestion.city }}, {{ suggestion.region }} {{ suggestion.postal }}</span>
              </span>
              <ChevronDown :size="16" class="-rotate-90 shrink-0 text-slate-400" />
            </button>
          </div>
          <p class="text-[11px] text-slate-400">Address search by <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer" class="underline">Geoapify</a> · Data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" class="underline">OpenStreetMap contributors</a></p>
        </template>
      </div>
      <label class="field col-span-2 sm:col-span-1">City
        <input v-model="address.city" @input="addressSelected = false" placeholder="City" autocomplete="address-level2" />
      </label>
      <label class="field">State / region
        <input v-model="address.region" @input="addressSelected = false" placeholder="TN" autocomplete="address-level1" />
      </label>
      <label class="field">ZIP / postal
        <input v-model="address.postal" @input="addressSelected = false" placeholder="Postal code" autocomplete="postal-code" />
      </label>
      <label class="field">Job / reference ID
        <input v-model="address.reference" placeholder="Optional" />
      </label>
      <label class="field col-span-2">Notes
        <textarea v-model="address.notes" rows="2" placeholder="Access notes, gate code reminder, inspection details…" />
      </label>
      <div class="col-span-2 flex justify-end"><button type="submit" class="button-secondary text-xs !py-2">Done</button></div>
    </form>
  </section>
</template>
