import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homeVenueOf, venueHint } from '../../src/data/homeVenues.ts';

const id = (text: string) => text;

test('each home club gets its own court, and unknown clubs get none', () => {
  assert.equal(homeVenueOf('onic')?.name, 'Bandeja Padel Arena, Jakarta');
  assert.equal(homeVenueOf('belio')?.name, 'Padel Cult, Tangerang Selatan');
  assert.equal(homeVenueOf('yasika')?.name, 'The Sphere, Bali');
  for (const club of ['rosiade', 'aas', 'asc', 'exodia', '']) assert.equal(homeVenueOf(club), undefined);
});

test('the hint tells a confirmed court from a likely one, and asks when none is known', () => {
  assert.match(venueHint(id, 'onic', 'Bandeja Padel Arena, Jakarta'), /^Kandang/);
  assert.match(venueHint(id, 'aubry', 'Aubry Arena, Samarinda'), /^Perkiraan/);
  assert.match(venueHint(id, 'asc', ''), /belum diketahui/);
  assert.equal(venueHint(id, 'asc', 'Lapangan lain'), '');
  assert.equal(venueHint(id, 'onic', 'Lapangan lain'), '');
});
