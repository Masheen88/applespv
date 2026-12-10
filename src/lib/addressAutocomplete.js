// Geoapify browser key: restrict it to the deployed website in your dashboard.
const BASE_URL = 'https://api.geoapify.com/v1/geocode';
const TENNESSEE_RECT = 'rect:-90.4,34.9,-81.5,36.8';
// Cache the provider's actual state boundary for the current page session.
// Do not cache failed or aborted requests.
const boundaryCache = new Map();
const clean = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

function isTennessee(item) {
  const code = clean(item.state_code).toUpperCase();
  const state = clean(item.state).toLowerCase();
  return clean(item.country_code).toLowerCase() === 'us'
    && (code === 'TN' || (!code && state === 'tennessee'))
    && (!state || state === 'tennessee' || state === 'tn');
}

async function getResults(endpoint, params, fetchImpl, signal) {
  const response = await fetchImpl(`${BASE_URL}/${endpoint}?${new URLSearchParams(params)}`, { signal });
  if (!response.ok) throw new Error('Address lookup unavailable.');
  const data = await response.json();
  return Array.isArray(data.results) ? data.results : [];
}

async function getTennesseeFilter(apiKey, fetchImpl, signal) {
  if (boundaryCache.has(apiKey)) return `countrycode:us|place:${boundaryCache.get(apiKey)}`;
  try {
    const results = await getResults('search', {
      text: 'Tennessee, United States', type: 'state', filter: 'countrycode:us',
      limit: '5', format: 'json', lang: 'en', apiKey,
    }, fetchImpl, signal);
    const state = results.find(item => isTennessee(item) && item.result_type === 'state' && clean(item.place_id));
    if (state) {
      boundaryCache.set(apiKey, state.place_id);
      return `countrycode:us|place:${state.place_id}`;
    }
  } catch (error) {
    if (signal?.aborted || error.name === 'AbortError') throw error;
    // If boundary discovery is unavailable, use a regional rectangle instead.
  }
  // The rectangle overlaps adjacent states. Strict response validation below
  // prevents any non-Tennessee address from appearing, even in this fallback.
  return `countrycode:us|${TENNESSEE_RECT}`;
}

// Accept only complete Tennessee addresses; never guess missing postal data.
export function normalizeAddress(item) {
  if (!item || !isTennessee(item)) return null;
  const number = clean(item.housenumber);
  const road = clean(item.street);
  const city = [item.city, item.town, item.village, item.municipality].map(clean).find(Boolean);
  const postal = clean(item.postcode);
  if (!number || !road || !city || !/^\d{5}(-\d{4})?$/.test(postal)) return null;
  const street = `${number} ${road}`;
  return { label: `${street}, ${city}, TN ${postal}`, street, city, region: 'TN', postal };
}

// A single selection replaces only the four location fields, not job metadata.
export function applyAddressSelection(address, suggestion) {
  const { street, city, region, postal } = suggestion;
  Object.assign(address, { street, city, region, postal });
}

export async function searchAddresses(query, { apiKey, signal, fetchImpl = globalThis.fetch } = {}) {
  const text = query.trim();
  if (text.length < 4) return [];
  if (!apiKey) throw new Error('Address autocomplete has not been configured.');
  const filter = await getTennesseeFilter(apiKey, fetchImpl, signal);
  signal?.throwIfAborted();
  // Ask for extra candidates so duplicates and incomplete results do not crowd
  // out the five complete, selectable Tennessee addresses.
  const results = await getResults('autocomplete', {
    text, filter, limit: '20', format: 'json', lang: 'en', apiKey,
  }, fetchImpl, signal);
  const unique = new Map();
  for (const item of results) {
    const address = normalizeAddress(item);
    if (address && !unique.has(address.label.toLowerCase())) unique.set(address.label.toLowerCase(), address);
  }
  return [...unique.values()].slice(0, 5);
}
