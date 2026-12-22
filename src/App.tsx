import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Compass,
  LayoutDashboard,
  Radio,
  Scale,
  Trophy,
  Users,
} from 'lucide-react';
import type { CoachStudyBookmark, UpcomingLeagueFixture } from './types/padel';
import { INITIAL_COACH_BOOKMARKS } from './data/iplSeedData';
import { hasDatabase, useLeague } from './data/db';
import { openMatchStore, useMatchStore } from './data/useMatchStore';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { DashboardView } from './components/DashboardView';
import { MatchAnalyzerView } from './components/MatchAnalyzerView';
import { LiveMatchRecorderView } from './components/LiveMatchRecorderView';
import { TeamScoutingView } from './components/TeamScoutingView';
import { LeagueStandingsView } from './components/LeagueStandingsView';
import { PlayersDataCenterView } from './components/PlayersDataCenterView';
import { FipRulesGuideView } from './components/FipRulesGuideView';
import { UsersView } from './components/UsersView';
import { DatabaseButton } from './components/DatabaseButton';

type ActiveModule =
  | 'DASHBOARD'
  | 'MATCH_ANALYZER'
  | 'LIVE_RECORDER'
  | 'TEAM_SCOUTING'
  | 'STANDINGS'
  | 'PLAYERS_DATA'
  | 'FIP_RULES'
  | 'USERS';

const STORAGE_KEY_MATCHES = 'ipl_2026_strict_verbatim_v4';
const STORAGE_KEY_BOOKMARKS = 'ipl_2026_strict_verbatim_bm_v4';

const matchStore = openMatchStore(STORAGE_KEY_MATCHES);

const LEGACY_STORAGE_KEYS = [
  'ipl_2026_official_skorapp_v3',
  'ipl_2026_bookmarks_v2',
  'ipl_2026_matches_v1',
  'ipl_2026_matches_v2',
  'ipl_2026_bookmarks_v1',
];

const AppShell: React.FC = () => {
  const { lang, setLang, t } = useLanguage();

  const [chosenTab, setActiveTab] = useState<ActiveModule>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('match') ? 'MATCH_ANALYZER' : 'DASHBOARD';
  });

  const { teams } = useLeague();
  const { account, ...sync } = useMatchStore(matchStore);
  const guest = account.role === 'guest';
  const activeTab: ActiveModule = guest
    ? 'STANDINGS'
    : chosenTab === 'USERS' && account.role !== 'superadmin' ? 'DASHBOARD' : chosenTab;
  const { matches } = sync;

  const [bookmarks, setBookmarks] = useState<CoachStudyBookmark[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BOOKMARKS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return INITIAL_COACH_BOOKMARKS;
  });

  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('match') || '';
  });

  const [scoutingTeams, setScoutingTeams] = useState<{ my: string; opp: string }>({
    my: teams[0].id,
    opp: teams[1].id,
  });

  const [prefilledFixture, setPrefilledFixture] = useState<UpcomingLeagueFixture | null>(null);

  useEffect(() => {
    try {
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(oldKey);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(bookmarks));
    } catch {
      // Ignore
    }
  }, [bookmarks]);

  const handleUpdateMatchVideoUrl = (matchId: string, videoUrl: string | undefined) => {
    const match = matches.find((m) => m.id === matchId);
    if (match) matchStore.save({ ...match, videoUrl });
  };

  const handleAddBookmark = (bm: Omit<CoachStudyBookmark, 'id' | 'createdAt'>) => {
    const created: CoachStudyBookmark = {
      ...bm,
      id: `bm-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setBookmarks((prev) => [created, ...prev]);
  };

  const handleDeleteBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleResetSeedData = () => {
    if (
      sync.dirty.size > 0 &&
      !window.confirm(
        t(
          `${sync.dirty.size} laga hanya ada di perangkat ini dan akan hilang. Lanjutkan?`,
          `${sync.dirty.size} matches are only on this device and will be lost. Continue?`
        )
      )
    ) {
      return;
    }
    matchStore.reset();
    localStorage.removeItem(STORAGE_KEY_BOOKMARKS);
    setBookmarks(INITIAL_COACH_BOOKMARKS);
    setSelectedMatchId('');
  };

  const hasLiveMatch = matches.some((m) => m.status === 'LIVE');

  const navItems: Array<{
    key: ActiveModule;
    label: string;
    icon: React.ReactNode;
    badge?: string;
    isLiveDot?: boolean;
  }> = [
    {
      key: 'DASHBOARD',
      label: t('Beranda', 'Overview'),
      icon: <LayoutDashboard className="w-3.5 h-3.5" />,
    },
    {
      key: 'MATCH_ANALYZER',
      label: t('Catatan Laga', 'Match Study'),
      icon: <Activity className="w-3.5 h-3.5" />,
    },
    {
      key: 'LIVE_RECORDER',
      label: t('Input Skor', 'Scorer'),
      icon: <Radio className="w-3.5 h-3.5" />,
      isLiveDot: hasLiveMatch,
    },
    {
      key: 'TEAM_SCOUTING',
      label: t('Studi Tim', 'Team Study'),
      icon: <Compass className="w-3.5 h-3.5" />,
      badge: bookmarks.length > 0 ? String(bookmarks.length) : undefined,
    },
    {
      key: 'STANDINGS',
      label: t('Klasemen', 'Standings'),
      icon: <Trophy className="w-3.5 h-3.5" />,
    },
    {
      key: 'PLAYERS_DATA',
      label: t('Pemain & Data', 'Players & Data'),
      icon: <Award className="w-3.5 h-3.5" />,
    },
    {
      key: 'FIP_RULES',
      label: t('Panduan FIP', 'FIP Guide'),
      icon: <Scale className="w-3.5 h-3.5" />,
    },
    {
      key: 'USERS',
      label: t('Pengguna', 'Users'),
      icon: <Users className="w-3.5 h-3.5" />,
    },
  ];
  const openTabs = navItems.filter(({ key }) =>
    guest ? key === 'STANDINGS' : key !== 'USERS' || account.role === 'superadmin'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1E2420]">
      {/* Warm Editorial Humanized Header */}
      <header className="sticky top-0 z-40 bg-[#FCFBF8]/92 backdrop-blur-md border-b border-[#E8E2D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Top Row: Club Journal Brand + Language Switcher on mobile/tablet */}
          <div className="flex items-center justify-between gap-4">
            <div
              onClick={() => setActiveTab('DASHBOARD')}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div className="shrink-0 w-9 h-9 rounded-full bg-[#214232] text-[#FAF8F4] flex items-center justify-center font-serif-display font-semibold text-sm tracking-tight shadow-xs group-hover:bg-[#193326] transition-colors">
                ipl
              </div>
              <div>
                <div className="font-serif-display font-semibold text-base sm:text-lg text-[#1E2420] leading-tight flex items-center gap-2">
                  <span>Indonesian Padel League</span>
                  <span className="hidden sm:inline text-[11px] font-heading font-semibold px-2 py-0.5 rounded-full bg-[#EFEAE0] text-[#5B635D]">
                    2026
                  </span>
                </div>
                <div className="hidden sm:block text-xs text-[#68706A]">
                  {t(
                    'Buku catatan pertandingan & ruang belajar taktik klub',
                    'Match notebook & club tactical study room'
                  )}
                </div>
              </div>
            </div>

            {/* Mobile/Tablet Language Switcher */}
            <div className="xl:hidden shrink-0 flex items-center gap-2">
              {hasDatabase && <DatabaseButton state={sync} account={account} />}
              <div
                role="group"
                aria-label="Language selector"
                className="inline-flex items-center bg-[#F2EDE4] p-0.5 rounded-full border border-[#E4DECFE0]"
              >
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    lang === 'id'
                      ? 'bg-white text-[#1E2420] shadow-xs'
                      : 'text-[#68706A] hover:text-[#1E2420]'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    lang === 'en'
                      ? 'bg-white text-[#1E2420] shadow-xs'
                      : 'text-[#68706A] hover:text-[#1E2420]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          {/* Navigation + Desktop Language Switcher */}
          <div className="flex items-center justify-between gap-3">
            <nav className="flex items-center gap-1 overflow-x-auto pb-0.5 xl:pb-0">
              {openTabs.map((item) => {
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (item.key !== 'LIVE_RECORDER') setPrefilledFixture(null);
                      setActiveTab(item.key);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 xl:px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#214232] text-[#FAF8F4] shadow-xs'
                        : 'text-[#525A54] hover:bg-[#EFEAE0] hover:text-[#1E2420]'
                    }`}
                  >
                    <span className="xl:hidden">{item.icon}</span>
                    <span>{item.label}</span>
                    {item.isLiveDot && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          active ? 'bg-[#E59866]' : 'bg-[#C85A32]'
                        }`}
                        title={t('Sedang merekam pertandingan', 'Match recording in progress')}
                      />
                    )}
                    {item.badge && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#E6E0D4] text-[#3E4640]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Desktop Bilingual ID / EN Switcher */}
            <div className="hidden xl:flex shrink-0 items-center gap-2 pl-2 border-l border-[#E8E2D8]">
              {hasDatabase && <DatabaseButton state={sync} account={account} />}
              <div
                role="group"
                aria-label="Language selector"
                className="inline-flex items-center bg-[#F2EDE4] p-0.5 rounded-full border border-[#E5DFD3]"
              >
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    lang === 'id'
                      ? 'bg-white text-[#1E2420] shadow-xs'
                      : 'text-[#68706A] hover:text-[#1E2420]'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    lang === 'en'
                      ? 'bg-white text-[#1E2420] shadow-xs'
                      : 'text-[#68706A] hover:text-[#1E2420]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {activeTab === 'DASHBOARD' && (
          <DashboardView
            teams={teams}
            matches={matches}
            bookmarks={bookmarks}
            onOpenMatchAnalysis={(mId) => {
              setSelectedMatchId(mId);
              setActiveTab('MATCH_ANALYZER');
            }}
            onStartLiveRecorder={() => setActiveTab('LIVE_RECORDER')}
            onOpenTeamScouting={(myId, oppId) => {
              setScoutingTeams({ my: myId, opp: oppId });
              setActiveTab('TEAM_SCOUTING');
            }}
            onOpenStandings={() => setActiveTab('STANDINGS')}
            onOpenPlayersData={() => setActiveTab('PLAYERS_DATA')}
          />
        )}

        {activeTab === 'MATCH_ANALYZER' && matches.length === 0 && (
          <section className="card-human rounded-3xl p-6 sm:p-9 space-y-3">
            <h1 className="font-serif-display text-2xl font-semibold">
              {t('Belum ada laga yang dicatat', 'No matches recorded yet')}
            </h1>
            <p className="max-w-xl text-sm text-[#525A54] leading-relaxed">
              {t(
                'Statistik, grafik, dan daftar poin muncul di sini begitu Anda mencatat pertandingan.',
                'Statistics, charts, and the point list appear here once you record a match.'
              )}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('LIVE_RECORDER')}
              className="px-4 py-2.5 rounded-2xl bg-[#214232] text-[#FAF8F4] hover:bg-[#183326] text-sm font-semibold cursor-pointer"
            >
              {t('Catat laga baru', 'Record new match')}
            </button>
          </section>
        )}

        {activeTab === 'MATCH_ANALYZER' && matches.length > 0 && (
          <MatchAnalyzerView
            matches={matches}
            selectedMatchId={selectedMatchId}
            onSelectMatchId={setSelectedMatchId}
            teams={teams}
            bookmarks={bookmarks}
            onAddBookmark={handleAddBookmark}
            canEditVideo={matchStore.canEdit}
            onUpdateMatchVideoUrl={handleUpdateMatchVideoUrl}
            onDeleteMatch={!hasDatabase || account.role === 'superadmin' ? matchStore.remove : undefined}
            onJumpToTeamScouting={(homeId, awayId) => {
              setScoutingTeams({ my: homeId, opp: awayId });
              setActiveTab('TEAM_SCOUTING');
            }}
          />
        )}

        {activeTab === 'LIVE_RECORDER' && (
          <LiveMatchRecorderView
            key={prefilledFixture?.id || 'default-recorder'}
            teams={teams}
            matches={matches}
            prefilledFixture={prefilledFixture}
            canEdit={matchStore.canEdit}
            onSaveOrUpdateMatch={matchStore.save}
            onDiscardMatch={matchStore.remove}
            onOpenMatchAnalysis={(mId) => {
              setSelectedMatchId(mId);
              setActiveTab('MATCH_ANALYZER');
            }}
          />
        )}

        {activeTab === 'TEAM_SCOUTING' && (
          <TeamScoutingView
            teams={teams}
            matches={matches}
            initialMyTeamId={scoutingTeams.my}
            initialOpponentId={scoutingTeams.opp}
            bookmarks={bookmarks}
            onDeleteBookmark={handleDeleteBookmark}
            onJumpToMatchPoint={(mId) => {
              setSelectedMatchId(mId);
              setActiveTab('MATCH_ANALYZER');
            }}
          />
        )}

        {activeTab === 'STANDINGS' && (
          <LeagueStandingsView
            guest={guest}
            teams={teams}
            matches={matches}
            onOpenMatch={(mId) => {
              setSelectedMatchId(mId);
              setActiveTab('MATCH_ANALYZER');
            }}
            onOpenTeamStudy={(teamId) => {
              const other = teams.find((t) => t.id !== teamId)?.id || teams[0].id;
              setScoutingTeams({ my: teamId, opp: other });
              setActiveTab('TEAM_SCOUTING');
            }}
            onRecordUpcomingFixture={(fx) => {
              setPrefilledFixture(fx);
              setActiveTab('LIVE_RECORDER');
            }}
          />
        )}

        {activeTab === 'PLAYERS_DATA' && (
          <PlayersDataCenterView
            matches={matches}
            teams={teams}
            onImportMatchesJson={matchStore.addMany}
            onResetSeedData={handleResetSeedData}
          />
        )}

        {activeTab === 'USERS' && <UsersView me={account.email} />}

        {activeTab === 'FIP_RULES' && (
          <FipRulesGuideView onGoToRecorder={() => setActiveTab('LIVE_RECORDER')} />
        )}
      </main>

      {/* Humanized Editorial Footer */}
      <footer className="border-t border-[#E8E2D8] bg-[#F5F2EB] py-6 px-4 sm:px-6 text-xs text-[#68706A]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span className="font-serif-display font-semibold text-[#1E2420]">
              Indonesian Padel League 2026
            </span>{' '}
            · {t('Diselenggarakan bersama balé by btn', 'Presented by balé by btn')}
          </div>
          <div>
            {t(
              'Catatan reli per poin, peta lapangan 20×10m & arsip belajar bersama antar klub',
              'Point-by-point match logs, 20×10m court mapping & shared club tactical archive'
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => (
  <LanguageProvider>
    <AppShell />
  </LanguageProvider>
);

export default App;
