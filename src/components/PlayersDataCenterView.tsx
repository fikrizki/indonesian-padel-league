import React, { useMemo, useState } from 'react';
import { Download, Info, RotateCcw, Search, Star, Upload } from 'lucide-react';
import type { ClubTeam, MatchRecord } from '../types/padel';
import { computeLeaguePlayerLeaderboard } from '../utils/analyticsEngine';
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
    a.download = `indonesian-padel-league-2026-dataset.json`;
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
    a.download = `ipl-2026-all-recorded-points.csv`;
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
        const valid = arr.filter((x) => x && x.id && Array.isArray(x.points) && x.players);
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
    <div className="space-y-8">
      {/* Player Individual Notebook */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-serif-display text-2xl font-semibold text-[#1E2420]">
              {t(
                `Statistik pukulan pemain tercatat (${leaderboard.length})`,
                `Recorded player stroke statistics (${leaderboard.length})`
              )}
            </h1>
            <p className="text-xs sm:text-sm text-[#68706A] mt-0.5">
              {t(
                'Hanya memuat pemain dari pertandingan yang memiliki rekaman poin PadlStats (tanpa estimasi untuk pemain yang belum direkam).',
                'Includes strictly players from matches with recorded PadlStats point logs (zero estimated stats for unrecorded players).'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#68706A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Cari pemain atau klub...', 'Search player or club...')}
                className="bg-[#FAF8F4] border border-[#DCD5C7] rounded-full pl-9 pr-4 py-2 font-medium text-[#1E2420]"
              />
            </div>

            <select
              aria-label={t('Filter klub', 'Filter by club')}
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              className="bg-[#FAF8F4] border border-[#DCD5C7] rounded-full px-4 py-2 font-semibold text-[#1E2420]"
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
          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex items-start gap-2.5 text-[#525A54]">
              <Info className="w-4 h-4 text-[#8C7A4B] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#1E2420] block mb-0.5">
                  {t(
                    'Belum ada statistik pukulan PadlStats untuk filter ini',
                    'No PadlStats stroke statistics recorded for this filter yet'
                  )}
                </strong>
                {t(
                  'Rekaman poin PadlStats saat ini baru mencakup pemain dari laga BELIO MIDNIGHT BORNEO vs YASIKA PADEL CLUB.',
                  'Recorded PadlStats point logs currently cover players from BELIO MIDNIGHT BORNEO vs YASIKA PADEL CLUB.'
                )}
              </div>
            </div>

            {selectedClubObj && (
              <div className="pt-3 border-t border-[#E5DFD3] space-y-2.5">
                <div className="font-semibold text-[#1E2420]">
                  {t(
                    `Daftar skuad resmi ${selectedClubObj.name} di SkorApp:`,
                    `Official SkorApp squad roster for ${selectedClubObj.name}:`
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[...selectedClubObj.menRoster, ...selectedClubObj.womenRoster].map((pl) => (
                    <span
                      key={pl}
                      className="px-3 py-1 rounded-full bg-white border border-[#E5DFD3] text-[#1E2420] font-medium"
                    >
                      {pl}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8E2D8] text-[#68706A] font-semibold">
                  <th className="py-3 px-3 text-center w-10">#</th>
                  <th className="py-3 px-4">{t('Pemain & posisi tercatat', 'Player & logged slot')}</th>
                  <th className="py-3 px-3">{t('Klub', 'Club')}</th>
                  <th className="py-3 px-3 text-center">{t('Laga', 'Matches')}</th>
                  <th className="py-3 px-3 text-center">MVP</th>
                  <th className="py-3 px-3 text-center">{t('Winner', 'Winners')}</th>
                  <th className="py-3 px-3 text-center">{t('Salah sendiri', 'Unforced err')}</th>
                  <th className="py-3 px-3 text-center">{t('Selisih', 'Net diff')}</th>
                  <th className="py-3 px-3">{t('Winner terbanyak', 'Top winner shot')}</th>
                  <th className="py-3 px-3">{t('Arah error tersering', 'Common miss')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBE1]">
                {filteredPlayers.map((p, idx) => (
                  <tr key={`${p.name}-${p.clubId}`} className="hover:bg-[#FAF8F4]">
                    <td className="py-3.5 px-3 text-center font-serif-display text-sm font-semibold">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-sm text-[#1E2420]">{p.name}</div>
                      <div className="text-xs text-[#68706A]">{p.courtSideLabel}</div>
                    </td>
                    <td className="py-3.5 px-3 text-[#3E4640] font-medium">{p.clubName}</td>
                    <td className="py-3.5 px-3 text-center font-mono-num">{p.matchesPlayed}</td>
                    <td className="py-3.5 px-3 text-center">
                      {p.mvpCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FDF4E3] text-[#9A6B19] text-xs font-semibold">
                          <Star className="w-3 h-3 fill-[#C98A2C] text-[#C98A2C]" />
                          {p.mvpCount}×
                        </span>
                      ) : (
                        <span className="text-[#9A9F9B]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono-num text-[#216E4E] font-semibold">
                      {p.winners}
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono-num text-[#B84A32] font-semibold">
                      {p.unforcedErrors}
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono-num">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          p.diff > 0
                            ? 'bg-[#DCE7DF] text-[#1D402E]'
                            : p.diff < 0
                              ? 'bg-[#FBEAE5] text-[#B84A32]'
                              : 'bg-[#EFEAE0] text-[#525A54]'
                        }`}
                      >
                        {p.diff > 0 ? `+${p.diff}` : p.diff}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      {p.signatureShot ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#EFF5F1] text-[#214232] text-xs font-medium">
                          {p.signatureShot} ({p.signatureShotCount})
                        </span>
                      ) : (
                        <span className="text-[#9A9F9B]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      {p.mostCommonErrorDir ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#FAF2EE] text-[#9E4731] text-xs font-medium">
                          {formatErrorReason(p.mostCommonErrorDir)}
                        </span>
                      ) : (
                        <span className="text-[#9A9F9B]">—</span>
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
      <section className="surface-warm rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl">
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">
              {t('Berbagi & cadangkan data pertandingan', 'Share & back up match data')}
            </h2>
            <p className="text-xs sm:text-sm text-[#5B635D] mt-1 leading-relaxed">
              {t(
                'Staf analis setiap klub dapat mengunduh seluruh tabel poin tercatat ke Excel/CSV atau memuat file rekaman JSON resmi antar perangkat.',
                'Club analysts can export all recorded points to CSV/Excel or import verified JSON match files across devices.'
              )}
            </p>
            {importFeedback && (
              <div className="mt-3 px-3.5 py-2 rounded-xl bg-white border border-[#DCD5C7] text-[#1E2420] text-xs font-semibold inline-block">
                {importFeedback}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportAllPointsCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Unduh semua poin (.CSV)', 'Download all points (.CSV)')}</span>
            </button>

            <button
              type="button"
              onClick={handleExportFullLeagueJson}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#DCD5C7] hover:bg-[#FAF8F4] text-[#1E2420] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Cadangkan (.JSON)', 'Backup (.JSON)')}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#DCD5C7] hover:bg-[#FAF8F4] text-[#1E2420] text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{t('Muat file (.JSON)', 'Import (.JSON)')}</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportJsonFile}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={onResetSeedData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-[#68706A] hover:text-[#1E2420] text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Kembalikan data resmi awal', 'Reset to official data')}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
