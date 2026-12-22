import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Tv } from 'lucide-react';
import type { ClubTeam, CourtSlot, MatchRecord, UpcomingLeagueFixture } from '../types/padel';
import { parseClockInputToSeconds, parseYouTubeUrl } from '../utils/youtubeUtils';
import { positionOf } from '../utils/padelScoring';
import { homeVenueOf, venueHint } from '../data/homeVenues';
import { useLanguage } from '../i18n/LanguageContext';
import { LiveScorer } from './LiveScorer';

interface LiveMatchRecorderViewProps {
  teams: ClubTeam[];
  matches: MatchRecord[];
  prefilledFixture?: UpcomingLeagueFixture | null;
  /** False for matches someone else is scoring. */
  canEdit: (matchId: string) => boolean;
  onSaveOrUpdateMatch: (match: MatchRecord) => void;
  onDiscardMatch: (matchId: string) => void;
  onOpenMatchAnalysis: (matchId: string) => void;
}

const SCORING_HERE = 'ipl_scoring_here';

export const LiveMatchRecorderView: React.FC<LiveMatchRecorderViewProps> = ({
  teams,
  matches,
  prefilledFixture,
  canEdit,
  onSaveOrUpdateMatch,
  onDiscardMatch,
  onOpenMatchAnalysis,
}) => {
  const { t } = useLanguage();

  const liveMatches = matches.filter((m) => (m.status === 'LIVE' || m.undecided) && canEdit(m.id));
  const [activeId, setActiveId] = useState<string | null>(() => {
    const resumed = prefilledFixture
      ? liveMatches.find(
          (m) =>
            m.homeTeamId === prefilledFixture.homeTeamId &&
            m.awayTeamId === prefilledFixture.awayTeamId &&
            m.round === prefilledFixture.round &&
            m.category === prefilledFixture.division
        )
      : // With several courts running, only reopen the one scored on this device.
        liveMatches.find((m) => m.id === localStorage.getItem(SCORING_HERE));
    return resumed?.id ?? null;
  });
  const activeMatch = matches.find((m) => m.id === activeId && canEdit(m.id));

  useEffect(() => {
    if (activeId) localStorage.setItem(SCORING_HERE, activeId);
  }, [activeId]);

  const initialHomeId = prefilledFixture?.homeTeamId || 'yasika';
  const initialAwayId = prefilledFixture?.awayTeamId || 'aubry';
  const initialDiv = prefilledFixture?.division || 'IPL - Men';
  const initHomeTeam = teams.find((tm) => tm.id === initialHomeId) || teams[0];
  const initAwayTeam = teams.find((tm) => tm.id === initialAwayId) || teams[1];
  const initHomePool =
    initialDiv === 'IPL - Women' ? initHomeTeam.womenRoster : initHomeTeam.menRoster;
  const initAwayPool =
    initialDiv === 'IPL - Women' ? initAwayTeam.womenRoster : initAwayTeam.menRoster;

  const [homeTeamId, setHomeTeamId] = useState(initialHomeId);
  const [awayTeamId, setAwayTeamId] = useState(initialAwayId);
  const [homeLeftName, setHomeLeftName] = useState(
    initHomePool[0] || 'Made Eskar Bholenath Revilla'
  );
  const [homeRightName, setHomeRightName] = useState(initHomePool[1] || 'Irfandi Hendrawan');
  const [awayLeftName, setAwayLeftName] = useState(initAwayPool[0] || 'Miguel Melero Bernal');
  const [awayRightName, setAwayRightName] = useState(initAwayPool[1] || 'Mario Harley Alibasa');
  const [roundLabel, setRoundLabel] = useState(prefilledFixture?.round || 'ROUND 67');
  const [fixtureLabel, setFixtureLabel] = useState(
    prefilledFixture?.tieLabel.split(' · ')[0] || 'TIE 1'
  );
  const [category, setCategory] = useState<MatchRecord['category']>(initialDiv);
  // Null until typed by hand: the venue then follows the home club.
  const [typedVenue, setTypedVenue] = useState<string | null>(null);
  const venue = typedVenue ?? homeVenueOf(homeTeamId)?.name ?? '';
  const [scoringRule, setScoringRule] = useState<'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT'>(
    'GOLDEN_POINT'
  );
  const [maxSetsFormat, setMaxSetsFormat] = useState<3 | 5>(3);
  const [outOfCourtAllowed, setOutOfCourtAllowed] = useState<boolean>(true);
  const [initialFirstServer, setInitialFirstServer] = useState<CourtSlot>('HOME_LEFT');
  const [youtubeSetupUrl, setYoutubeSetupUrl] = useState<string>('');
  const [youtubeStreamOffset, setYoutubeStreamOffset] = useState<string>('00:00:00');
  const homeClubObj = useMemo(
    () => teams.find((tm) => tm.id === homeTeamId) || teams[0],
    [teams, homeTeamId]
  );
  const awayClubObj = useMemo(
    () => teams.find((tm) => tm.id === awayTeamId) || teams[1],
    [teams, awayTeamId]
  );
  const isWomenCategory = category === 'IPL - Women' || category === "Women's Open";
  const homeRosterOptions = isWomenCategory ? homeClubObj.womenRoster : homeClubObj.menRoster;
  const awayRosterOptions = isWomenCategory ? awayClubObj.womenRoster : awayClubObj.menRoster;

  const syncTeamDefaults = (
    nextHomeId: string,
    nextAwayId: string,
    nextCat: MatchRecord['category']
  ) => {
    const hc = teams.find((tm) => tm.id === nextHomeId) || teams[0];
    const ac = teams.find((tm) => tm.id === nextAwayId) || teams[1];
    const women = nextCat === 'IPL - Women' || nextCat === "Women's Open";
    const hp = women ? hc.womenRoster : hc.menRoster;
    const ap = women ? ac.womenRoster : ac.menRoster;
    if (hp[0]) setHomeLeftName(hp[0]);
    if (hp[1]) setHomeRightName(hp[1]);
    if (ap[0]) setAwayLeftName(ap[0]);
    if (ap[1]) setAwayRightName(ap[1]);
  };

  const setupProblem =
    homeTeamId === awayTeamId
      ? t('Pilih dua klub yang berbeda.', 'Choose two different clubs.')
      : homeLeftName === homeRightName || awayLeftName === awayRightName
        ? t('Pilih dua pemain berbeda di setiap pasangan.', 'Choose two different players in each pair.')
        : null;

  const handleStartNewMatch = () => {
    const hTeam = teams.find((tm) => tm.id === homeTeamId) || teams[0];
    const aTeam = teams.find((tm) => tm.id === awayTeamId) || teams[1];
    const newId = `ipl-live-${Date.now()}`;

    const initialOrder: Array<CourtSlot | null> = [initialFirstServer, null, null, null];

    const freshMatch: MatchRecord = {
      id: newId,
      competition: 'INDONESIAN PADEL LEAGUE 2026',
      round: roundLabel,
      fixture: fixtureLabel,
      matchLabel: 'MATCH 1',
      category,
      venue: venue.trim(),
      session: 'Live Scorer Session',
      date: new Date().toLocaleDateString('sv-SE'),
      officialScorer: 'IPL Match Scorer',
      status: 'LIVE',
      scoringRule,
      bestOf: maxSetsFormat,
      outOfCourtAllowed,
      serviceOrder: initialOrder,
      homeTeamId: hTeam.id,
      awayTeamId: aTeam.id,
      homeTeamName: hTeam.name,
      awayTeamName: aTeam.name,
      players: {
        HOME_LEFT: {
          id: `${newId}-hl`,
          name: homeLeftName,
          shortName: homeLeftName.split(' ').slice(0, 2).join(' '),
          slot: 'HOME_LEFT',
          side: 'HOME',
          courtSideLabel: 'HOME LEFT',
          color: '#EA580C',
        },
        HOME_RIGHT: {
          id: `${newId}-hr`,
          name: homeRightName,
          shortName: homeRightName.split(' ').slice(0, 2).join(' '),
          slot: 'HOME_RIGHT',
          side: 'HOME',
          courtSideLabel: 'HOME RIGHT',
          color: '#7C3AED',
        },
        AWAY_LEFT: {
          id: `${newId}-al`,
          name: awayLeftName,
          shortName: awayLeftName.split(' ').slice(0, 2).join(' '),
          slot: 'AWAY_LEFT',
          side: 'AWAY',
          courtSideLabel: 'AWAY LEFT',
          color: '#2563EB',
        },
        AWAY_RIGHT: {
          id: `${newId}-ar`,
          name: awayRightName,
          shortName: awayRightName.split(' ').slice(0, 2).join(' '),
          slot: 'AWAY_RIGHT',
          side: 'AWAY',
          courtSideLabel: 'AWAY RIGHT',
          color: '#059669',
        },
      },
      sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
      currentPointScore: { home: '0', away: '0' },
      currentServerSlot: initialFirstServer,
      videoUrl: youtubeSetupUrl.trim() || undefined,
      videoStartSeconds:
        parseYouTubeUrl(youtubeSetupUrl)?.startSeconds ||
        parseClockInputToSeconds(youtubeStreamOffset),
      incidents: [],
      points: [],
    };

    onSaveOrUpdateMatch(freshMatch);
    setActiveId(newId);
  };

  if (activeMatch) {
    return (
      <LiveScorer
        key={activeMatch.id}
        match={activeMatch}
        onSave={onSaveOrUpdateMatch}
        onDiscard={(id) => {
          setActiveId(null);
          onDiscardMatch(id);
        }}
        onNewMatch={() => setActiveId(null)}
        onOpenAnalysis={onOpenMatchAnalysis}
      />
    );
  }

  return (
    <div className="space-y-6">
      {liveMatches.length > 0 && (
        <section className="card-human rounded-3xl p-5 sm:p-6">
          <h2 className="font-serif-display text-lg font-semibold mb-2">
            {t('Lanjutkan mencatat', 'Continue scoring')}
          </h2>
          <ul className="divide-y divide-[#F0EBE1]">
            {liveMatches.map((m) => (
              <li key={m.id} className="py-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm">
                  <strong className="block">
                    {m.homeTeamName} vs {m.awayTeamName}
                  </strong>
                  <span className="text-[#68706A]">
                    {m.round && `${m.round}, `}{positionOf(m).sets.map((s) => `${s.homeGames}–${s.awayGames}`).join(' ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveId(m.id)}
                  className="min-h-11 px-5 rounded-full bg-[#214232] text-[#FAF8F4] text-sm font-semibold hover:bg-[#183326] cursor-pointer"
                >
                  {m.undecided ? t('Simpan atau buang', 'Save or discard') : t('Lanjutkan', 'Continue')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card-human rounded-3xl p-6 sm:p-9 space-y-7">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-semibold text-[#214232]">
            {t('Lembar pencatatan pertandingan baru', 'New match recording sheet')}
          </div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1E2420]">
            {t(
              'Siapkan pasangan pemain & aturan pertandingan',
              'Set up player pairs & match rules'
            )}
          </h1>
          <p className="text-sm text-[#525A54] leading-relaxed">
            {t(
              'Pilih kedua klub, tentukan siapa yang melakukan servis pertama (Serve 1), dan tempelkan link siaran YouTube bila pertandingan ini ditayangkan secara live.',
              'Choose both clubs, pick who serves first (Serve 1), and optionally paste the YouTube Live link if the match is being streamed.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Home Pair */}
          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4">
            <div className="text-xs font-semibold text-[#B84A32]">
              {t('Pasangan tuan rumah (Home)', 'Home pair')}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525A54] mb-1">
                {t('Klub', 'Club')}
              </label>
              <select
                value={homeTeamId}
                onChange={(e) => {
                  setHomeTeamId(e.target.value);
                  setTypedVenue(null);
                  syncTeamDefaults(e.target.value, awayTeamId, category);
                }}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#525A54] mb-1">
                  {t('Pemain sisi kiri (Revés)', 'Left player (Revés)')}
                </label>
                <select
                  value={homeLeftName}
                  onChange={(e) => setHomeLeftName(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {homeRosterOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525A54] mb-1">
                  {t('Pemain sisi kanan (Drive)', 'Right player (Drive)')}
                </label>
                <select
                  value={homeRightName}
                  onChange={(e) => setHomeRightName(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {homeRosterOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Away Pair */}
          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4">
            <div className="text-xs font-semibold text-[#216E4E]">
              {t('Pasangan tamu (Away)', 'Away pair')}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525A54] mb-1">
                {t('Klub', 'Club')}
              </label>
              <select
                value={awayTeamId}
                onChange={(e) => {
                  setAwayTeamId(e.target.value);
                  syncTeamDefaults(homeTeamId, e.target.value, category);
                }}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#525A54] mb-1">
                  {t('Pemain sisi kiri (Revés)', 'Left player (Revés)')}
                </label>
                <select
                  value={awayLeftName}
                  onChange={(e) => setAwayLeftName(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {awayRosterOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525A54] mb-1">
                  {t('Pemain sisi kanan (Drive)', 'Right player (Drive)')}
                </label>
                <select
                  value={awayRightName}
                  onChange={(e) => setAwayRightName(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {awayRosterOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Rules & Optional YouTube Live Stream */}
        <div className="surface-warm rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="text-xs font-semibold text-[#1E2420]">
            {t(
              'Aturan FIP, pemilihan Serve 1 & siaran YouTube',
              'FIP rules, first server & YouTube broadcast'
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Pemegang Serve 1 (manual)', 'First server (Serve 1)')}
              </label>
              <select
                value={initialFirstServer}
                onChange={(e) => setInitialFirstServer(e.target.value as CourtSlot)}
                className="w-full bg-white border border-[#214232] rounded-xl px-3 py-2 font-semibold text-[#1E2420]"
              >
                <option value="HOME_LEFT">Home Left: {homeLeftName}</option>
                <option value="HOME_RIGHT">Home Right: {homeRightName}</option>
                <option value="AWAY_LEFT">Away Left: {awayLeftName}</option>
                <option value="AWAY_RIGHT">Away Right: {awayRightName}</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Aturan skor 40–40', 'Deuce rule (40–40)')}
              </label>
              <select
                value={scoringRule}
                onChange={(e) =>
                  setScoringRule(
                    e.target.value as 'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT'
                  )
                }
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              >
                <option value="GOLDEN_POINT">Punto de Oro (Golden Point)</option>
                <option value="ADVANTAGE">Advantage</option>
                <option value="STAR_POINT">FIP Star Point</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Jumlah set', 'Match format')}
              </label>
              <select
                value={maxSetsFormat}
                onChange={(e) => setMaxSetsFormat(Number(e.target.value) as 3 | 5)}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              >
                <option value={3}>Best of 3 Sets</option>
                <option value={5}>Best of 5 Sets</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Aksi keluar pintu (Rule 16)', 'Out-of-court play (Rule 16)')}
              </label>
              <select
                value={outOfCourtAllowed ? 'YES' : 'NO'}
                onChange={(e) => setOutOfCourtAllowed(e.target.value === 'YES')}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              >
                <option value="YES">{t('Diizinkan', 'Authorized')}</option>
                <option value="NO">{t('Tidak diizinkan', 'Not allowed')}</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Divisi', 'Division')}
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as MatchRecord['category'];
                  setCategory(nextCat);
                  syncTeamDefaults(homeTeamId, awayTeamId, nextCat);
                }}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              >
                <option value="IPL - Men">IPL - Men</option>
                <option value="IPL - Women">IPL - Women</option>
                <option value="Men's Local">Men&apos;s Local</option>
                <option value="Men's Pro">Men&apos;s Pro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Putaran (Round)', 'Round')}
              </label>
              <input
                type="text"
                value={roundLabel}
                onChange={(e) => setRoundLabel(e.target.value)}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              />
            </div>
            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Nomor partai / Tie', 'Tie / Fixture')}
              </label>
              <input
                type="text"
                value={fixtureLabel}
                onChange={(e) => setFixtureLabel(e.target.value)}
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              />
            </div>
            <div>
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Lokasi lapangan', 'Court venue')}
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setTypedVenue(e.target.value)}
                aria-describedby="venue-hint"
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
              />
              <p id="venue-hint" className="mt-1 text-[#68706A]">
                {venueHint(t, homeTeamId, venue)}
              </p>
            </div>
          </div>

          {/* Optional YouTube Live Streaming Link */}
          <div className="pt-4 border-t border-[#E4DECFE0] grid grid-cols-1 md:grid-cols-12 gap-3.5 text-xs">
            <div className="md:col-span-8">
              <label className="flex items-center gap-1.5 font-semibold text-[#1E2420] mb-1">
                <Tv className="w-3.5 h-3.5 text-[#B84A32]" />
                <span>
                  {t(
                    'Tautan live streaming atau video YouTube (opsional)',
                    'YouTube live stream or replay link (optional)'
                  )}
                </span>
              </label>
              <input
                type="url"
                value={youtubeSetupUrl}
                onChange={(e) => setYoutubeSetupUrl(e.target.value)}
                placeholder="https://www.youtube.com/live/... atau https://youtu.be/..."
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2 text-[#1E2420]"
              />
              {youtubeSetupUrl.trim() && (
                <div className="mt-1.5 text-[11px]">
                  {parseYouTubeUrl(youtubeSetupUrl) ? (
                    <span className="text-[#216E4E] font-semibold">
                      {t(
                        `Tautan YouTube dikenali (ID: ${parseYouTubeUrl(youtubeSetupUrl)?.videoId}). Video otomatis tampil di meja skor dan halaman analisa.`,
                        `YouTube link recognized (ID: ${parseYouTubeUrl(youtubeSetupUrl)?.videoId}). Player will embed automatically.`
                      )}
                    </span>
                  ) : (
                    <span className="text-[#9A6B19]">
                      {t(
                        'Pastikan alamat berasal dari youtube.com atau youtu.be.',
                        'Please check that the address is a valid youtube.com or youtu.be URL.'
                      )}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="md:col-span-4">
              <label className="block font-medium text-[#525A54] mb-1">
                {t('Waktu mulai di tayangan (opsional)', 'Stream start offset (optional)')}
              </label>
              <input
                type="text"
                value={youtubeStreamOffset}
                onChange={(e) => setYoutubeStreamOffset(e.target.value)}
                placeholder="00:00:00"
                className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-mono-num"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-4">
          {setupProblem && (
            <p role="alert" className="text-sm font-medium text-[#B84A32]">
              {setupProblem}
            </p>
          )}
          <button
            type="button"
            onClick={handleStartNewMatch}
            disabled={Boolean(setupProblem)}
            className="disabled:opacity-40 inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#214232] text-[#FAF8F4] font-semibold text-sm hover:bg-[#183326] shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {t('Mulai catat pertandingan ini', 'Start recording this match')}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
};
