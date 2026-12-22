import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Search, Upload } from 'lucide-react';
import type { ClubTeam, MatchRecord } from '../types/padel';
import { computeLeaguePlayerLeaderboard } from '../utils/analyticsEngine';
import { isMatchRecord } from '../data/matchStore';
import { useLanguage } from '../i18n/LanguageContext';

interface PlayersDataCenterViewProps {
  matches: MatchRecord[];
  teams: ClubTeam[];
  onImportMatchesJson: (imported: MatchRecord[]) => void;
  onResetSeedData: () => void;
}

export const PlayersDataCenterView: React.FC<PlayersDataCenterViewProps> = ({
  matches,
  teams,
  onImportMatchesJson,
  onResetSeedData,
}) => {
  const { t, formatErrorReason } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [clubFilter, setClubFilter] = useState('ALL');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const leaderboard = useMemo(
    () => computeLeaguePlayerLeaderboard(matches, teams),
    [matches, teams]
  );

  const filteredPlayers = useMemo(() => {
    return leaderboard.filter((p) => {
      if (clubFilter !== 'ALL' && p.clubId !== clubFilter) return false;
      if (
        searchQuery.trim() &&
        !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !p.clubName.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [leaderboard, clubFilter, searchQuery]);

  const selectedClubObj = useMemo(
    () => (clubFilter === 'ALL' ? null : teams.find((tm) => tm.id === clubFilter) || null),
    [teams, clubFilter]
  );

  const handleExportFullLeagueJson = () => {
    const payload = JSON.stringify(matches, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `midnightstats-ipl-2026.json`;
    a.click();
  };

  const handleExportAllPointsCsv = () => {
    const headers = [
      'MatchId',
      'Fixture',
      'Category',
      'HomeTeam',
      'AwayTeam',
      'PointNo',
      'Timestamp',
      'Set',
      'Game',
      'ActingPlayer',
      'ActingSide',
      'Outcome',
      'PointWinner',
      'ShotType',
      'ErrorDirection',
      'BreakPoint',
      'RallyLength',
    ];

    const rows: string[] = [headers.join(',')];
    for (const m of matches) {
      for (const pt of m.points) {
        rows.push(
          [
            m.id,
            `"${m.round} ${m.fixture}"`,
            `"${m.category}"`,
            `"${m.homeTeamName}"`,
            `"${m.awayTeamName}"`,
            pt.displayNumber,
            pt.timestamp,
            pt.setNumber,
            pt.gameNumber,
            `"${m.players[pt.actingSlot].name}"`,
            pt.actingSide,
            pt.outcome,
            pt.pointWinnerSide,
            `"${pt.shotType}"`,
            pt.errorDirection || '',
            pt.isBreakPoint ? 'YES' : 'NO',
            pt.rallyLength ?? '',
          ].join(',')
        );
      }
    }

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `midnightstats-ipl-2026-points.csv`;
    a.click();
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        const valid = arr.filter(isMatchRecord);
        if (valid.length === 0) {
          setImportFeedback(
            t(
              'Format file belum sesuai dengan struktur rekaman pertandingan.',
              'File format does not match the match record schema.'
            )
          );
          return;
        }
        onImportMatchesJson(valid);
        setImportFeedback(
          t(
            `Berhasil menambahkan ${valid.length} pertandingan ke catatan liga.`,
            `Successfully imported ${valid.length} match records.`
          )
        );
      } catch {
        setImportFeedback(t('Gagal membaca file JSON.', 'Could not read JSON file.'));
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-14">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 mb-6">
          <div>
            <h1 className="font-display text-6xl sm:text-8xl">{t('Pemain', 'Players')}</h1>
            <p className="mt-3 max-w-xl text-sand">
              {t(
                'Winner dan error tiap pemain, dihitung dari laga yang dicatat poin per poin.',
                'Every player’s winners and errors, counted from matches recorded point by point.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 max-sm:w-full">
            <div className="relative max-sm:w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-stone absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label={t('Cari pemain atau klub', 'Search player or club')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Cari pemain atau klub', 'Search player or club')}
                className="w-full min-h-11 bg-night border border-edge rounded-md pl-9 pr-4 py-2 font-medium text-ivory"
              />
            </div>

            <select
              aria-label={t('Filter klub', 'Filter by club')}
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              className="max-sm:w-full min-h-11 bg-night border border-edge rounded-md px-3 py-2 text-ivory"
            >
              <option value="ALL">{t('Semua klub peserta', 'All clubs')}</option>
              {teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredPlayers.length === 0 ? (
          <div className="border-t border-line pt-5 space-y-4">
            <div className="text-sand">
              <div>
                <strong className="text-ivory block mb-0.5">
                  {t(
                    'Belum ada statistik pukulan untuk filter ini',
                    'No stroke statistics recorded for this filter yet'
                  )}
                </strong>
                {t(
                  'Statistik pemain terisi setelah laganya dicatat lewat Input Skor.',
                  'Player statistics fill in once their match is recorded in the Scorer.'
                )}
              </div>
            </div>

            {selectedClubObj && (
              <div className="pt-3 border-t border-line space-y-2.5">
                <div className="font-semibold text-ivory">
                  {t(
                    `Daftar skuad resmi ${selectedClubObj.name} di SkorApp:`,
                    `Official SkorApp squad roster for ${selectedClubObj.name}:`
                  )}
                </div>
                <p className="text-sand">
                  {[...selectedClubObj.menRoster, ...selectedClubObj.womenRoster].join(', ')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-sm text-stone">
                  <th scope="col" className="py-3 px-1 sm:px-3 text-center w-8 sm:w-10 font-normal">#</th>
                  <th scope="col" className="py-3 px-2 sm:px-4 font-normal">{t('Pemain & posisi tercatat', 'Player & logged slot')}</th>
                  <th scope="col" className="hidden md:table-cell py-3 px-3 font-normal">{t('Klub', 'Club')}</th>
                  <th scope="col" className="hidden md:table-cell py-3 px-3 text-center font-normal">{t('Laga', 'Matches')}</th>
                  <th scope="col" className="hidden md:table-cell py-3 px-3 text-center font-normal">MVP</th>
                  <th scope="col" className="py-3 px-3 text-center font-normal">{t('Winner', 'Winners')}</th>
                  <th scope="col" className="py-3 px-3 text-center font-normal">{t('Salah sendiri', 'Unforced err')}</th>
                  <th scope="col" className="hidden sm:table-cell py-3 px-3 text-center font-normal">{t('Selisih', 'Net diff')}</th>
                  <th scope="col" className="hidden lg:table-cell py-3 px-3 font-normal">{t('Winner terbanyak', 'Top winner shot')}</th>
                  <th scope="col" className="hidden lg:table-cell py-3 px-3 font-normal">{t('Arah error tersering', 'Common miss')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredPlayers.map((p, idx) => (
                  <tr key={`${p.name}-${p.clubId}`} className="hover:bg-line">
                    <td className="py-3.5 px-1 sm:px-3 text-center font-display text-3xl text-stone">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-2 sm:px-4">
                      <div className="font-semibold text-lg text-ivory">{p.name}</div>
                      <div className="text-xs text-stone">{p.courtSideLabel.endsWith('LEFT') ? t('kiri', 'left') : t('kanan', 'right')}<span className="md:hidden">, {p.clubName}</span></div>
                    </td>
                    <td className="hidden md:table-cell py-3.5 px-3 text-sand font-medium">{p.clubName}</td>
                    <td className="hidden md:table-cell py-3.5 px-3 text-center font-num">{p.matchesPlayed}</td>
                    <td className="hidden md:table-cell py-3.5 px-3 text-center">
                      {p.mvpCount > 0 ? (
                        <span className="font-display text-2xl text-gold">{p.mvpCount}</span>
                      ) : (
                        <span className="text-stone">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-center font-display text-4xl text-win">
                      {p.winners}
                    </td>
                    <td className="py-3.5 px-3 text-center font-display text-4xl text-loss">
                      {p.unforcedErrors}
                    </td>
                    <td className="hidden sm:table-cell py-3.5 px-3 text-center font-num">
                      <span
                        className="font-display text-2xl text-ivory"
                      >
                        {p.diff > 0 ? `+${p.diff}` : p.diff}
                      </span>
                    </td>
                    <td className="hidden lg:table-cell py-3.5 px-3">
                      {p.signatureShot ? (
                        <span className="text-sand">
                          {p.signatureShot} ({p.signatureShotCount})
                        </span>
                      ) : (
                        <span className="text-stone">-</span>
                      )}
                    </td>
                    <td className="hidden lg:table-cell py-3.5 px-3">
                      {p.mostCommonErrorDir ? (
                        <span className="text-sand">
                          {formatErrorReason(p.mostCommonErrorDir)}
                        </span>
                      ) : (
                        <span className="text-stone">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Open Data & Backup Shelf */}
      <section className="panel-plain rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl text-ivory">
              {t('Berbagi & cadangkan data pertandingan', 'Share & back up match data')}
            </h2>
            <p className="text-xs sm:text-sm text-sand mt-1 leading-relaxed">
              {t(
                'Staf analis setiap klub dapat mengunduh seluruh tabel poin tercatat ke Excel/CSV atau memuat file rekaman JSON resmi antar perangkat.',
                'Club analysts can export all recorded points to CSV/Excel or import verified JSON match files across devices.'
              )}
            </p>
            {importFeedback && (
              <div className="mt-3 px-3.5 py-2 rounded-xl bg-night border border-edge text-ivory text-xs font-semibold inline-block">
                {importFeedback}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportAllPointsCsv}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 focus-within:outline-2 focus-within:outline-gold-light rounded-md bg-gold text-midnight text-xs font-semibold hover:bg-gold-light cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Unduh semua poin (.CSV)', 'Download all points (.CSV)')}</span>
            </button>

            <button
              type="button"
              onClick={handleExportFullLeagueJson}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 focus-within:outline-2 focus-within:outline-gold-light rounded-md bg-night border border-edge hover:bg-line text-ivory text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Cadangkan (.JSON)', 'Backup (.JSON)')}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 min-h-11 px-4 focus-within:outline-2 focus-within:outline-gold-light rounded-md bg-night border border-edge hover:bg-line text-ivory text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{t('Muat file (.JSON)', 'Import (.JSON)')}</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportJsonFile}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={onResetSeedData}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 focus-within:outline-2 focus-within:outline-gold-light rounded-md text-stone hover:text-ivory text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Kosongkan data di perangkat ini', 'Clear data on this device')}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
