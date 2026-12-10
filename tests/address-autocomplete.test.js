import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAddresses, normalizeAddress, applyAddressSelection } from '../src/lib/addressAutocomplete.js';

// Fictional provider responses keep tests independent of the live API and key.
const tn = { country_code: 'us', state: 'Tennessee', state_code: 'TN' };
const boundary = { ...tn, result_type: 'state', place_id: 'test-tn-boundary' };
const address = { ...tn, housenumber: '123', street: 'Example St', city: 'Lebanon', postcode: '37087' };
const expected = { label: '123 Example St, Lebanon, TN 37087', street: '123 Example St', city: 'Lebanon', region: 'TN', postal: '37087' };
const response = results => ({ ok: true, json: async () => ({ results }) });

test('does not request short queries', async () => {
  assert.deepEqual(await searchAddresses('12 ', { fetchImpl: () => { throw Error('Unexpected fetch'); } }), []);
});
test('reports missing configuration without a network request', async () => {
  await assert.rejects(searchAddresses('123 Main'), /not been configured/);
});
test('discovers Tennessee boundary and reuses it for subsequent searches', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  const fetchImpl = async (url, opts) => {
    const { pathname, searchParams: params } = new URL(url);
    calls.push(pathname);
    assert.equal(opts.signal, signal);
    if (pathname.endsWith('/search')) {
      assert.equal(params.get('text'), 'Tennessee, United States');
      assert.equal(params.get('type'), 'state');
      assert.equal(params.get('filter'), 'countrycode:us');
      return response([boundary]);
    }
    assert.equal(params.get('text'), '123 Example');
    assert.equal(params.get('filter'), 'countrycode:us|place:test-tn-boundary');
    assert.equal(params.get('limit'), '20');
    return response([address, { ...address, state_code: 'KY', state: 'Kentucky' }, { ...address, postcode: '' }, address]);
  };
  const options = { apiKey: 'boundary-test', fetchImpl, signal };
  assert.deepEqual(await searchAddresses('123 Example', options), [expected]);
  assert.deepEqual(await searchAddresses('123 Example', options), [expected]);
  assert.deepEqual(calls, ['/v1/geocode/search', '/v1/geocode/autocomplete', '/v1/geocode/autocomplete']);
});
test('regional fallback still rejects adjacent states and returns at most five unique matches', async () => {
  const results = await searchAddresses('123 Example', { apiKey: 'fallback-test', fetchImpl: async url => {
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith('/search')) return response([]);
    assert.match(searchParams.get('filter'), /^countrycode:us\|rect:/);
    return response([{ ...address, state_code: 'GA', state: 'Georgia' }, ...Array.from({ length: 8 }, (_, i) => ({ ...address, housenumber: String(123 + i) }))]);
  } });
  assert.equal(results.length, 5);
  assert.deepEqual(results[0], expected);
  assert.ok(results.every(result => result.region === 'TN'));
});
test('normalizes state names, town and village fields, and ZIP+4', () => {
  assert.deepEqual(normalizeAddress({ ...address, state_code: undefined, city: '', town: 'Lebanon' }), expected);
  assert.equal(normalizeAddress({ ...address, city: '', village: 'Example Village', postcode: '37087-1234' }).postal, '37087-1234');
});
test('rejects incomplete, contradictory and foreign address data', () => {
  for (const item of [null, { ...address, country_code: 'ca' }, { ...address, state: 'Kentucky' }, { ...address, state_code: 'KY' }, { ...address, state: '', state_code: '' }, { ...address, housenumber: '' }, { ...address, street: '' }, { ...address, city: '' }, { ...address, postcode: '' }]) {
    assert.equal(normalizeAddress(item), null);
  }
});
test('one selection replaces all four old location fields and preserves notes and reference', () => {
  const fields = { street: 'Old Street', city: 'Old City', region: 'KY', postal: '40000', reference: 'Job 123', notes: 'Existing notes' };
  applyAddressSelection(fields, expected);
  assert.deepEqual(fields, { street: expected.street, city: expected.city, region: 'TN', postal: '37087', reference: 'Job 123', notes: 'Existing notes' });
});
test('aborted boundary request does not initiate a fallback search', async () => {
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(searchAddresses('123 Example', { apiKey: 'abort-test', signal: controller.signal, fetchImpl: async () => {
    calls++;
    controller.abort();
    throw controller.signal.reason;
  } }), { name: 'AbortError' });
  assert.equal(calls, 1);
});
test('handles provider failure', async () => {
  await assert.rejects(searchAddresses('123 Main', { apiKey: 'failure-test', fetchImpl: async () => ({ ok: false }) }), /unavailable/);
});
