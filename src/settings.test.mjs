import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILMS } from './films.ts';
import { PAPERS } from './geometry.ts';
import { readSettings, saveSettings } from './settings.ts';

const defaults = { preset: 0.03, custom: null, customOn: false, color: '#ffffff', paper: PAPERS[0], film: null, keepDate: true };

test('settings come back as they were saved', () => {
  const settings = { preset: 0.12, custom: 0.2, customOn: true, color: '#000000', paper: PAPERS[3], film: FILMS[2], keepDate: false };
  assert.deepEqual(readSettings(saveSettings(settings)), settings);
  assert.deepEqual(readSettings(saveSettings(defaults)), defaults);
});
test('missing, broken or outdated settings go back to the defaults', () => {
  for (const text of ['', '{', 'null', '5', '{}', '{"preset":9,"custom":0.5,"customOn":true,"color":"red","paper":"7:1","film":"Gone"}'])
    assert.deepEqual(readSettings(text), defaults, text);
});
