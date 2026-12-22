import { useState } from 'react';
import { useLeague } from '../../../src/data/db';
import { homeVenueOf, venueHint } from '../../../src/data/homeVenues';
import type { CourtSlot, MatchRecord, MatchSlotPlayer } from '../../../src/types/padel';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import { shortTeam, teamById } from '../store';
import { Crest, Segments, TopBar } from '../ui';
import { sideOf, slotsOf } from '../../../src/utils/padelScoring';

const SLOTS: CourtSlot[] = ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'];
const COLORS: Record<CourtSlot, string> = {
  HOME_LEFT: '#EA580C', HOME_RIGHT: '#7C3AED', AWAY_LEFT: '#2563EB', AWAY_RIGHT: '#059669',
};
const EMPTY: Record<CourtSlot, string> = { HOME_LEFT: '', HOME_RIGHT: '', AWAY_LEFT: '', AWAY_RIGHT: '' };
const firstTwo = (name: string) => name.split(' ').slice(0, 2).join(' ');
const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export function Setup({ fixtureId, onStart }: { fixtureId: string; onStart: (m: MatchRecord) => void }) {
  const { t } = useLanguage();
  const league = useLeague();
  const fixture = league.fixtures.find((f) => f.id === fixtureId);
  const [category, setCategory] = useState<'IPL - Men' | 'IPL - Women'>(fixture?.division ?? 'IPL - Men');
  const [teams, setTeams] = useState({ HOME: fixture?.homeTeamId ?? '', AWAY: fixture?.awayTeamId ?? '' });
  const [names, setNames] = useState(EMPTY);
  const [first, setFirst] = useState<CourtSlot | null>(null);
  const [rule, setRule] = useState<MatchRecord['scoringRule']>('STAR_POINT');
  const [roundNo, setRoundNo] = useState(fixture?.round.replace(/\D/g, '') ?? '');
  const [tieNo, setTieNo] = useState(fixture?.division === 'IPL - Men' ? fixture.tieLabel : 'TIE 1');
  // Null until typed by hand: the venue then follows the home club.
  const [typedVenue, setTypedVenue] = useState<string | null>(null);
  const venue = typedVenue ?? homeVenueOf(teams.HOME)?.name ?? '';

  const women = category === 'IPL - Women';
  const rosterFor = (side: 'HOME' | 'AWAY') => {
    const team = teamById(teams[side]);
    return team ? (women ? team.womenRoster : team.menRoster) : [];
  };

  const missing =
    !teams.HOME || !teams.AWAY
      ? t('Pilih kedua klub.', 'Choose both clubs.')
      : SLOTS.some((s) => !names[s])
        ? t('Isi keempat posisi pemain.', 'Fill all four player positions.')
        : !first
          ? t('Pilih siapa yang servis pertama.', 'Choose who serves first.')
          : '';

  const start = () => {
    if (missing || !first) return;
    const id = `ipl-live-${Date.now()}`;
    const player = (slot: CourtSlot): MatchSlotPlayer => ({
      id: `${id}-${slot.toLowerCase()}`,
      name: names[slot],
      shortName: firstTwo(names[slot]),
      slot,
      side: sideOf(slot),
      courtSideLabel: slot.replace('_', ' '),
      color: COLORS[slot],
    });
    onStart({
      id,
      competition: 'Indonesian Padel League 2026',
      round: roundNo ? `ROUND ${roundNo}` : '',
      fixture: women ? 'Women Double' : tieNo,
      matchLabel: women ? 'Women Double' : tieNo,
      category,
      venue: venue.trim(),
      date: today(),
      officialScorer: 'IPL Courtside',
      status: 'LIVE',
      scoringRule: rule,
      serviceOrder: [first, null, null, null],
      homeTeamId: teams.HOME,
      awayTeamId: teams.AWAY,
      homeTeamName: teamById(teams.HOME)!.name,
      awayTeamName: teamById(teams.AWAY)!.name,
      players: {
        HOME_LEFT: player('HOME_LEFT'), HOME_RIGHT: player('HOME_RIGHT'),
        AWAY_LEFT: player('AWAY_LEFT'), AWAY_RIGHT: player('AWAY_RIGHT'),
      },
      sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
      currentPointScore: { home: '0', away: '0' },
      currentServerSlot: first,
      points: [],
    });
    location.replace(`#/score/${id}`);
  };

  const clearSide = (side: 'HOME' | 'AWAY') => {
    const [l, r] = slotsOf(side);
    setNames((n) => ({ ...n, [l]: '', [r]: '' }));
  };

  return (
    <div className="page">
      <TopBar title={t('Pertandingan baru', 'New match')} />
      <main>
        <Segments
          label={t('Divisi', 'Division')}
          value={category}
          options={[['IPL - Men', t('Putra', 'Men')], ['IPL - Women', t('Putri', 'Women')]]}
          onChange={(c) => {
            setCategory(c);
            setNames(EMPTY);
          }}
        />

        {(['HOME', 'AWAY'] as const).map((side) => (
          <fieldset key={side} className="team-setup">
            <legend>{side === 'HOME' ? t('Tuan rumah', 'Home') : t('Tamu', 'Away')}</legend>
            <label className="team-pick">
              <Crest teamId={teams[side]} name="?" />
              <span className="sr">{t('Klub', 'Club')}</span>
              <select
                value={teams[side]}
                onChange={(e) => {
                  setTeams({ ...teams, [side]: e.target.value });
                  clearSide(side);
                  if (side === 'HOME') setTypedVenue(null);
                }}
              >
                <option value="">{t('Pilih klub', 'Choose a club')}</option>
                {league.teams.map((c) => (
                  <option key={c.id} value={c.id} disabled={c.id === teams[side === 'HOME' ? 'AWAY' : 'HOME']}>
                    {shortTeam(c.name)}
                  </option>
                ))}
              </select>
            </label>
            <div className="pair">
              {slotsOf(side).map((slot, i, both) => (
                <label key={slot}>
                  {i === 0 ? t('Kiri', 'Left') : t('Kanan', 'Right')}
                  <select
                    value={names[slot]}
                    disabled={!teams[side]}
                    onChange={(e) => setNames({ ...names, [slot]: e.target.value })}
                  >
                    <option value="">{t('Pilih pemain', 'Choose')}</option>
                    {rosterFor(side).map((n) => (
                      <option key={n} value={n} disabled={n === names[both[1 - i]]}>{n}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <fieldset>
          <legend>{t('Servis pertama', 'First serve')}</legend>
          <div className="choices">
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                className="choice"
                disabled={!names[slot]}
                aria-pressed={first === slot}
                onClick={() => setFirst(slot)}
              >
                {names[slot] ? firstTwo(names[slot]) : t('Belum dipilih', 'Not chosen')}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>{t('Aturan saat 40–40', 'Rule at 40–40')}</legend>
          <Segments
            label={t('Aturan saat 40–40', 'Rule at 40–40')}
            value={rule}
            options={[['STAR_POINT', 'Star point'], ['GOLDEN_POINT', 'Golden point'], ['ADVANTAGE', 'Advantage']]}
            onChange={setRule}
          />
          <p className="hint">
            {rule === 'STAR_POINT'
              ? t('Dua kali advantage. Pada deuce ketiga, satu poin menentukan.', 'Two advantages. At the third deuce, one point decides.')
              : rule === 'GOLDEN_POINT'
                ? t('Satu poin langsung menentukan.', 'One point decides straight away.')
                : t('Harus unggul dua poin.', 'A two-point lead is needed.')}
          </p>
        </fieldset>

        <div className="pair">
          <label>
            {t('Ronde', 'Round')}
            <input inputMode="numeric" maxLength={3} value={roundNo} onChange={(e) => setRoundNo(e.target.value.replace(/\D/g, ''))} />
          </label>
          {!women && (
            <label>
              Tie
              <select value={tieNo} onChange={(e) => setTieNo(e.target.value)}>
                {['TIE 1', 'TIE 2', 'TIE 3'].map((x) => <option key={x} value={x}>{x.slice(-1)}</option>)}
              </select>
            </label>
          )}
        </div>
        <label>
          {t('Tempat (opsional)', 'Venue (optional)')}
          <input value={venue} aria-describedby="venue-hint" onChange={(e) => setTypedVenue(e.target.value)} />
        </label>
        <p id="venue-hint" className="hint">{venueHint(t, teams.HOME, venue)}</p>
      </main>
      <footer className="action-bar">
        <p className="hint" role="status">{missing}</p>
        <button type="button" className="button primary wide" disabled={Boolean(missing)} onClick={start}>
          {t('Mulai mencatat', 'Start scoring')}
        </button>
      </footer>
    </div>
  );
}
