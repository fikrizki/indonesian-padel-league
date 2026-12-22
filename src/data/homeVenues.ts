/**
 * Home court of each club, used to fill in the venue when a match is set up.
 *
 * SkorApp only lists one venue for the whole event, so these come from press reports
 * and the clubs themselves (looked up 22 December 2026). A club with no source is left out: never guess one here.
 */
export interface HomeVenue {
  name: string;
  /** False when the court is a likely home, but no source calls it the club's IPL home court. */
  confirmed: boolean;
}

const HOME_VENUES: Record<string, HomeVenue> = {
  // "Bandeja Padel Arena, Jakarta, menjadi kandang Onic Padel": sports.okezone.com, 7 Oct 2026
  onic: { name: 'Bandeja Padel Arena, Jakarta', confirmed: true },
  // "The Sphere, Bali, menjadi markas Yasika Padel Club": same article
  yasika: { name: 'The Sphere, Bali', confirmed: true },
  // "Blacksteel Home Venue, PadelBox": news.detik.com/berita/d-8720779, 23 Oct 2026 (no city given)
  blacksteel: { name: 'PadelBox', confirmed: true },
  // "Homebase baru: Padel Cult": the club's own social media guideline, December 2026
  belio: { name: 'Padel Cult, Tangerang Selatan', confirmed: true },
  // The club's own courts, host of FIP Bronze Banten in July 2026: padelfip.com
  dewa: { name: 'Dewa United Padel Club, Tangerang', confirmed: false },
  // Padel courts of the same name in the club's home province: metronews.co
  aubry: { name: 'Aubry Arena, Samarinda', confirmed: false },
  // No source found for: rosiade, aas (based in Makassar), asc, exodia
};

export const homeVenueOf = (teamId: string): HomeVenue | undefined => HOME_VENUES[teamId];

type Translate = (id: string, en: string) => string;

/** The line under the venue field, or '' when the venue needs no comment. */
export function venueHint(t: Translate, teamId: string, venue: string): string {
  if (!teamId) return '';
  const home = homeVenueOf(teamId);
  if (!home) {
    return venue.trim()
      ? ''
      : t('Kandang klub ini belum diketahui. Isi sendiri.', "This club's home court is not known yet. Type it in.");
  }
  if (venue !== home.name) return '';
  return home.confirmed
    ? t('Kandang tuan rumah.', "The home club's court.")
    : t('Perkiraan kandang tuan rumah. Cek dulu.', "Likely the home club's court. Please check.");
}
