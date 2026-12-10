// Geoapify browser key: restrict it to the deployed website in your dashboard.
export async function searchAddresses(query, { apiKey, signal, fetchImpl = globalThis.fetch } = {}) {
  const text = query.trim();
  if (text.length < 4) return [];
  if (!apiKey) throw new Error('Address autocomplete has not been configured.');
  const params = new URLSearchParams({ text, filter: 'countrycode:us', limit: '5', format: 'json', apiKey });
  const response = await fetchImpl(`https://api.geoapify.com/v1/geocode/autocomplete?${params}`, { signal });
  if (!response.ok) throw new Error('Address lookup unavailable.');
  const data = await response.json();
  // Return structured fields; never replace job reference or notes.
  return (Array.isArray(data.results) ? data.results : [])
    .filter(item => item.housenumber && item.street && item.formatted)
    .slice(0, 5)
    .map(item => ({
      label: item.formatted,
      street: `${item.housenumber} ${item.street}`,
      city: item.city || item.town || item.village || item.municipality || '',
      region: item.state_code || item.state || '',
      postal: item.postcode || '',
    }));
}
