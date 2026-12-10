import test from 'node:test';
import assert from 'node:assert/strict';
import { readLocalSettings, writeLocalSettings } from '../src/lib/localSettings.js';

test('address search requires explicit consent and persists', () => {
  let raw = JSON.stringify({ addressAutocomplete: 'true', address: { notes: 'keep' } });
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  const settings = readLocalSettings(storage);
  assert.equal(settings.addressAutocomplete, false);
  assert.equal(settings.address.notes, 'keep');
  settings.addressAutocomplete = true;
  assert.equal(writeLocalSettings(storage, settings), true);
  assert.equal(readLocalSettings(storage).addressAutocomplete, true);
});
