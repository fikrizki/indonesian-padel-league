import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { IPL_TEAMS } from '../../src/data/iplSeedData.ts';

test('every league club has a logo file named after its id', () => {
  const files = readdirSync(new URL('../../src/assets/clubs', import.meta.url)).filter((f) => /^[a-z]+\.jpg$/.test(f));
  assert.deepEqual(files.sort(), IPL_TEAMS.map((c) => `${c.id}.jpg`).sort());
});
