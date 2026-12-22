import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Search, Star, Upload } from 'lucide-react';
import type { ClubTeam, MatchRecord } from '../types/padel';
import { computeLeaguePlayerLeaderboard } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { CourtLinesPattern, TeamMonogram } from './Brand';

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

  const totalMvps = useMemo(
    () => leaderboard.reduce((acc, p) => acc + p.mvpCount, 0),
    [leaderboard]
  );
  const topMvp = useMemo(
    () => [...leaderboard].sort((a, b) => b.mvpCount - a.mvpCount)[0],
    [leaderboard]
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
            pt.rallyLength,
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
      {/* Stadium Directory Hero */}
      <section className="hero-stadium rounded-[28px] p-6 sm:p-9">
        <CourtLinesPattern className="pointer-events-none absolute -right-16 -top-6 w-[560px] text-white/[0.08]" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="eyebrow text-[#ECC27A]">
              {t('Pusat data individu · Musim 2026', 'Player data center · 2026 season')}
            </div>
            <h1 className="font-serif-display text-3xl sm:text-[42px] font-semibold leading-[1.06] text-[#F6F3E9]">
              {t('Catatan individu pemain ', 'Individual player records ')}
              <span className="italic text-[#ECC27A]">({leaderboard.length})</span>
            </h1>
            <p className="text-sm text-[#DCE4DA]/75 leading-relaxed max-w-xl">
              {t(
                'Ringkasan kontribusi pukulan winner, tingkat kesalahan sendiri, serta pukulan andalan tiap pemain dari laga yang telah direkam.',
                'Individual winners, unforced error discipline, and signature strokes aggregated across recorded matches.'
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/[0.07] backdrop-blur-md p-4 min-w-[260px] max-w-sm">
            <div className="eyebrow text-[10px] text-[#ECC27A]">
              {t('MVP terbanyak', 'Most MVP awards')}
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#ECC27A] text-[#17211B] flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 fill-[#17211B]" />
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-sm text-[#F6F3E9] truncate">
                  {topMvp?.name || '—'}
                </div>
                <div className="text-[11px] text-white/65 truncate">
                  {topMvp
                    ? `${topMvp.clubName} · ${topMvp.mvpCount}× MVP`
                    : t('Belum ada MVP tercatat', 'No MVPs recorded yet')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mt-8 border-t border-white/12 grid grid-cols-1 sm:grid-cols-3 gap-y-4">
          <div className="py-4 sm:pr-5 sm:border-r sm:border-white/10">
            <div className="eyebrow text-[10.5px] text-white/60">{t('Pemain terdaftar', 'Players listed')}</div>
            <div className="font-serif-display text-[26px] sm:text-[30px] font-semibold text-[#F6F3E9] leading-tight mt-1">
              {leaderboard.length}
            </div>
          </div>
          <div className="py-4 sm:px-5 sm:border-r sm:border-white/10">
            <div className="eyebrow text-[10.5px] text-white/60">{t('Klub terwakili', 'Clubs represented')}</div>
            <div className="font-serif-display text-[26px] sm:text-[30px] font-semibold text-[#F6F3E9] leading-tight mt-1">
              {new Set(leaderboard.map((p) => p.clubId)).size}
            </div>
          </div>
          <div className="py-4 sm:pl-5">
            <div className="eyebrow text-[10.5px] text-white/60">{t('Total gelar MVP', 'Total MVP awards')}</div>
            <div className="font-serif-display text-[26px] sm:text-[30px] font-semibold text-[#ECC27A] leading-tight mt-1">
              {totalMvps}
            </div>
          </div>
        </div>
      </section>

      {/* Player Individual Notebook */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="eyebrow text-[#216E4E]">{t('Direktori pemain', 'Player directory')}</div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
              {t('Peringkat kontribusi pemain', 'Player contribution ranking')}
            </h2>
            <p className="text-xs sm:text-sm text-[#68706A] mt-0.5">
              {t(
                'Filter berdasarkan klub atau cari nama pemain untuk membandingkan kontribusi individu.',
                'Filter by club or search a player to compare individual output.'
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E2D8] text-[#7C847E] font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3 text-center w-10">#</th>
                <th className="py-3 px-4">{t('Pemain & sisi lapangan', 'Player & court side')}</th>
                <th className="py-3 px-3">{t('Klub', 'Club')}</th>
                <th className="py-3 px-3 text-center">{t('Laga', 'Matches')}</th>
                <th className="py-3 px-3 text-center">MVP</th>
                <th className="py-3 px-3 text-center">{t('Winner', 'Winners')}</th>
                <th className="py-3 px-3 text-center">{t('Salah sendiri', 'Unforced err')}</th>
                <th className="py-3 px-3 text-center">{t('Selisih', 'Net diff')}</th>
                <th className="py-3 px-3">{t('Pukulan andalan', 'Signature shot')}</th>
                <th className="py-3 px-3">{t('Arah error tersering', 'Common miss')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE1]">
              {filteredPlayers.map((p, idx) => {
                const club = teams.find((tm) => tm.id === p.clubId);
                return (
                <tr
                  key={`${p.name}-${p.clubId}`}
                  className={`transition-colors ${idx < 3 ? 'bg-[#FBF8F2]/70 hover:bg-[#F8F4EB]' : 'hover:bg-[#FAF8F4]'}`}
                >
                  <td className="py-3.5 px-3 text-center">
                    <span
                      className={`inline-flex w-6 h-6 items-center justify-center rounded-full font-condensed text-xs font-bold ${
                        idx === 0
                          ? 'bg-[#1B4232] text-[#ECC27A]'
                          : idx < 3
                            ? 'bg-[#E9E1D3] text-[#17211B]'
                            : 'text-[#8A928C]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-sm text-[#17211B]">{p.name}</div>
                    <div className="text-xs text-[#68706A]">{p.role}</div>
                  </td>
                  <td className="py-3.5 px-3 text-[#3E4640] font-medium">
                    <span className="inline-flex items-center gap-2">
                      <TeamMonogram team={club} size="xs" />
                      <span className="hidden xl:inline">{p.clubName}</span>
                      <span className="xl:hidden">{club?.shortCode || p.clubName}</span>
                    </span>
                  </td>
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
                    <span className="px-2.5 py-1 rounded-full bg-[#EFF5F1] text-[#214232] text-xs font-medium">
                      {p.signatureShot} ({p.signatureShotCount})
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="px-2.5 py-1 rounded-full bg-[#FAF2EE] text-[#9E4731] text-xs font-medium">
                      {formatErrorReason(p.mostCommonErrorDir)}
                    </span>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredPlayers.length === 0 && (
          <div className="py-10 text-center text-sm text-[#68706A]">
            {t('Tidak ada pemain yang cocok dengan filter ini.', 'No players match these filters.')}
          </div>
        )}
      </section>

      {/* Open Data & Backup Shelf */}
      <section className="surface-warm rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl">
            <div className="eyebrow text-[#216E4E]">{t('Data terbuka', 'Open data')}</div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
              {t('Berbagi & cadangkan data pertandingan', 'Share & back up match data')}
            </h2>
            <p className="text-xs sm:text-sm text-[#5B635D] mt-1 leading-relaxed">
              {t(
                'Staf analis setiap klub dapat mengunduh seluruh tabel reli ke Excel/CSV untuk diolah lebih lanjut, atau bertukar file rekaman JSON antar perangkat.',
                'Club analysts can export every logged rally to CSV/Excel for deeper research, or exchange JSON match files across devices.'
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
              <span>{t('Kembalikan data awal', 'Reset sample data')}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
