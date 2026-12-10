import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAddresses } from '../src/lib/addressAutocomplete.js';

test('does not request short queries', async () => {
  assert.deepEqual(await searchAddresses('12 ', { fetchImpl: () => { throw Error('Unexpected fetch'); } }), []);
});
test('reports missing configuration without a network request', async () => {
  await assert.rejects(searchAddresses('123 Main'), /not been configured/);
});
test('queries US addresses and extracts structured fields', async () => {
  const signal = new AbortController().signal;
  const results = await searchAddresses('123 Main', { apiKey: 'test', signal, fetchImpl: async (url, opts) => {
    const params = new URL(url).searchParams;
    assert.equal(params.get('text'), '123 Main');
    assert.equal(params.get('filter'), 'countrycode:us');
    assert.equal(params.get('limit'), '5');
    assert.equal(opts.signal, signal);
    return { ok: true, json: async () => ({ results: [
      { formatted: '123 Main St, Example, TN 37000', housenumber: '123', street: 'Main St', city: 'Example', state_code: 'TN', postcode: '37000' },
      { formatted: 'Main St', street: 'Main St' },
    ] }) };
  } });
  assert.deepEqual(results, [{label:'123 Main St, Example, TN 37000', street:'123 Main St', city:'Example', region:'TN', postal:'37000'}]);
});
test('handles provider failure', async () => {
  await assert.rejects(searchAddresses('123 Main', { apiKey: 'test', fetchImpl: async () => ({ ok: false }) }), /unavailable/);
});
