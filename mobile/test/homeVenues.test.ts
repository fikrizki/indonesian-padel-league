import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homeVenueOf, venueHint } from '../../src/data/homeVenues.ts';
import { IPL_TEAMS } from '../../src/data/iplSeedData.ts';

const id = (text: string) => text;

test('every league club has its own home court, and unknown clubs get none', () => {
  const courts = IPL_TEAMS.map((c) => homeVenueOf(c.id));
  assert.ok(courts.every(Boolean));
  assert.equal(new Set(courts).size, IPL_TEAMS.length);
  assert.equal(homeVenueOf('rosiade'), 'Crown Padel Alam Sutera');
  assert.equal(homeVenueOf('belio'), 'Padel Cult, Tangerang Selatan');
  assert.equal(homeVenueOf('new-club'), undefined);
  assert.equal(homeVenueOf(''), undefined);
});

test('the hint names the home court, and asks for one when none is known', () => {
  assert.match(venueHint(id, 'onic', 'Bandeja Padel Arena, Jakarta'), /^Kandang tuan rumah/);
  assert.equal(venueHint(id, 'onic', 'Lapangan lain'), '');
  assert.match(venueHint(id, 'new-club', ''), /belum diketahui/);
  assert.equal(venueHint(id, 'new-club', 'Lapangan lain'), '');
});
