/**
 * Home court of each club, used to fill in the venue when a match is set up.
 *
 * SkorApp only lists one venue for the whole event, so these come from Belio's own sheet of
 * opponents ("Aset, logo lawan", IPL 2026, sent by the owner on 22 December 2026) and from the
 * press where noted. A club with no source is left out: never guess one here.
 */
const HOME_VENUES: Record<string, string> = {
  // Also "Bandeja Padel Arena, Jakarta, menjadi kandang Onic Padel": sports.okezone.com, 7 Oct 2026
  onic: 'Bandeja Padel Arena, Jakarta',
  // Also "The Sphere, Bali, menjadi markas Yasika Padel Club": same article
  yasika: 'The Sphere Padel Club, Bali',
  // Also "Blacksteel Home Venue, PadelBox": news.detik.com/berita/d-8720779, 23 Oct 2026
  blacksteel: 'PadelBox Kemang',
  // Not on the sheet of opponents. "Homebase baru: Padel Cult": the club's social media guideline
  belio: 'Padel Cult, Tangerang Selatan',
  // The sheet says "Dewa United Padel"; full name and city from padelfip.com
  dewa: 'Dewa United Padel Club, Tangerang',
  // The sheet says "Aubry Samarinda"; full name from metronews.co
  aubry: 'Aubry Arena, Samarinda',
  rosiade: 'Crown Padel Alam Sutera',
  aas: 'Beach Padel Club, Makassar',
  asc: 'Padel Pro Signature',
  exodia: 'Center Court Permata Hijau',
};

export const homeVenueOf = (teamId: string): string | undefined => HOME_VENUES[teamId];

type Translate = (id: string, en: string) => string;

/** The line under the venue field, or '' when the venue needs no comment. */
export function venueHint(t: Translate, teamId: string, venue: string): string {
  if (!teamId) return '';
  const home = homeVenueOf(teamId);
  if (home) return venue === home ? t('Kandang tuan rumah.', "The home club's court.") : '';
  return venue.trim()
    ? ''
    : t('Kandang klub ini belum diketahui. Isi sendiri.', "This club's home court is not known yet. Type it in.");
}
