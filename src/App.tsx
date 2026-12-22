import React, { useEffect, useRef, useState } from 'react';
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
    badge?: string;
    isLiveDot?: boolean;
  }> = [
    {
      key: 'DASHBOARD',
      label: t('Beranda', 'Overview'),
    },
    {
      key: 'MATCH_ANALYZER',
      label: t('Catatan Laga', 'Match Study'),
    },
    {
      key: 'LIVE_RECORDER',
      label: t('Input Skor', 'Scorer'),
      isLiveDot: hasLiveMatch,
    },
    {
      key: 'TEAM_SCOUTING',
      label: t('Studi Tim', 'Team Study'),
      badge: bookmarks.length > 0 ? String(bookmarks.length) : undefined,
    },
    {
      key: 'STANDINGS',
      label: t('Klasemen', 'Standings'),
    },
    {
      key: 'PLAYERS_DATA',
      label: t('Pemain & Data', 'Players & Data'),
    },
    {
      key: 'FIP_RULES',
      label: t('Panduan FIP', 'FIP Guide'),
    },
    {
      key: 'USERS',
      label: t('Pengguna', 'Users'),
    },
  ];
  const openTabs = navItems.filter(({ key }) =>
    guest ? key === 'STANDINGS' : key !== 'USERS' || account.role === 'superadmin'
  );

  const openTab = (key: ActiveModule) => {
    if (key !== 'LIVE_RECORDER') setPrefilledFixture(null);
    setActiveTab(key);
  };

  // The tabs scroll sideways on a phone, so keep the open one in sight.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [activeTab]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-midnight border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap xl:flex-nowrap items-center gap-x-2 sm:gap-x-5">
          <button
            type="button"
            onClick={() => openTab(guest ? 'STANDINGS' : 'DASHBOARD')}
            className="min-h-14 font-display text-3xl cursor-pointer"
          >
            Midnight<span className="outlined">Stats</span>
          </button>

          <div className="ml-auto shrink-0 xl:order-3 flex items-center gap-1 sm:gap-2">
            {hasDatabase && <DatabaseButton state={sync} account={account} />}
            <div role="group" aria-label={t('Bahasa', 'Language')} className="flex">
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={lang === code}
                  aria-label={code === 'id' ? 'Bahasa Indonesia' : 'English'}
                  onClick={() => setLang(code)}
                  className={`min-h-11 min-w-11 text-sm font-semibold uppercase cursor-pointer ${
                    lang === code ? 'text-ivory underline underline-offset-4 decoration-2' : 'text-stone hover:text-ivory'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <nav
            ref={navRef}
            aria-label={t('Halaman', 'Pages')}
            className="relative w-screen xl:w-auto xl:min-w-0 -mx-4 sm:-mx-6 xl:mx-0 px-2 sm:px-4 xl:px-0 flex overflow-x-auto [scrollbar-width:none]"
          >
            {openTabs.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-current={activeTab === item.key ? 'page' : undefined}
                onClick={() => openTab(item.key)}
                className={`shrink-0 inline-flex items-center gap-1.5 min-h-12 xl:min-h-14 px-2.5 xl:px-2 border-b-2 text-sm font-medium -outline-offset-4 cursor-pointer ${
                  activeTab === item.key
                    ? 'border-ivory text-ivory'
                    : 'border-transparent text-stone hover:text-ivory'
                }`}
              >
                {item.label}
                {item.isLiveDot && (
                  <span
                    role="img"
                    aria-label={t('Sedang merekam pertandingan', 'Match recording in progress')}
                    className="w-2 h-2 rounded-full bg-loss"
                  />
                )}
                {item.badge && <span className="text-xs text-gold font-num">{item.badge}</span>}
              </button>
            ))}
          </nav>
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
          <section className="panel rounded-3xl p-6 sm:p-9 space-y-3">
            <h1 className="font-display text-4xl">
              {t('Belum ada laga yang dicatat', 'No matches recorded yet')}
            </h1>
            <p className="max-w-xl text-sm text-sand leading-relaxed">
              {t(
                'Statistik, grafik, dan daftar poin muncul di sini begitu Anda mencatat pertandingan.',
                'Statistics, charts, and the point list appear here once you record a match.'
              )}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('LIVE_RECORDER')}
              className="px-4 py-2.5 rounded-2xl bg-gold text-midnight hover:bg-gold-light text-sm font-semibold cursor-pointer"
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

      <footer className="border-t border-line py-6 px-4 sm:px-6 text-sm text-stone">
        <p className="max-w-7xl mx-auto">
          {t(
            'MidnightStats mencatat Indonesian Padel League 2026, yang diselenggarakan bersama balé by btn.',
            'MidnightStats follows the Indonesian Padel League 2026, presented by balé by btn.'
          )}
        </p>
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
