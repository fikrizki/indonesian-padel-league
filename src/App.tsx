import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Compass,
  Globe,
  LayoutDashboard,
  Radio,
  Scale,
  Trophy,
} from 'lucide-react';
import { BrandMark, CourtLinesPattern } from './components/Brand';
import type { CoachStudyBookmark, MatchRecord, UpcomingLeagueFixture } from './types/padel';
import {
  INITIAL_COACH_BOOKMARKS,
  INITIAL_IPL_MATCHES,
  IPL_TEAMS,
} from './data/iplSeedData';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { DashboardView } from './components/DashboardView';
import { MatchAnalyzerView } from './components/MatchAnalyzerView';
import { LiveMatchRecorderView } from './components/LiveMatchRecorderView';
import { TeamScoutingView } from './components/TeamScoutingView';
import { LeagueStandingsView } from './components/LeagueStandingsView';
import { PlayersDataCenterView } from './components/PlayersDataCenterView';
import { FipRulesGuideView } from './components/FipRulesGuideView';

type ActiveModule =
  | 'DASHBOARD'
  | 'MATCH_ANALYZER'
  | 'LIVE_RECORDER'
  | 'TEAM_SCOUTING'
  | 'STANDINGS'
  | 'PLAYERS_DATA'
  | 'FIP_RULES';

const STORAGE_KEY_MATCHES = 'ipl_2026_official_skorapp_v3';
const STORAGE_KEY_BOOKMARKS = 'ipl_2026_bookmarks_v2';

const AppShell: React.FC = () => {
  const { lang, setLang, t } = useLanguage();

  const [activeTab, setActiveTab] = useState<ActiveModule>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('match') ? 'MATCH_ANALYZER' : 'DASHBOARD';
  });

  const [matches, setMatches] = useState<MatchRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MATCHES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return INITIAL_IPL_MATCHES;
  });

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
    return params.get('match') || INITIAL_IPL_MATCHES[0].id;
  });

  const [scoutingTeams, setScoutingTeams] = useState<{ my: string; opp: string }>({
    my: 'belio',
    opp: 'yasika',
  });

  const [prefilledFixture, setPrefilledFixture] = useState<UpcomingLeagueFixture | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MATCHES, JSON.stringify(matches));
    } catch {
      // Ignore
    }
  }, [matches]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(bookmarks));
    } catch {
      // Ignore
    }
  }, [bookmarks]);

  const handleSaveOrUpdateMatch = (updated: MatchRecord) => {
    setMatches((prev) => {
      const idx = prev.findIndex((m) => m.id === updated.id);
      if (idx === -1) return [updated, ...prev];
      const copy = [...prev];
      copy[idx] = updated;
      return copy;
    });
  };

  const handleUpdateMatchVideoUrl = (matchId: string, videoUrl: string | undefined) => {
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, videoUrl } : m))
    );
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

  const handleImportMatchesJson = (imported: MatchRecord[]) => {
    setMatches((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const im of imported) {
        map.set(im.id, im);
      }
      return Array.from(map.values());
    });
  };

  const handleResetSeedData = () => {
    localStorage.removeItem(STORAGE_KEY_MATCHES);
    localStorage.removeItem(STORAGE_KEY_BOOKMARKS);
    setMatches(INITIAL_IPL_MATCHES);
    setBookmarks(INITIAL_COACH_BOOKMARKS);
    setSelectedMatchId(INITIAL_IPL_MATCHES[0].id);
  };

  const hasLiveMatch = matches.some((m) => m.status === 'LIVE');
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const activeNavItem = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    activeNavItem?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeTab]);

  const handleSelectTab = (key: ActiveModule) => {
    if (key !== 'LIVE_RECORDER') setPrefilledFixture(null);
    setActiveTab(key);
  };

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
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      key: 'MATCH_ANALYZER',
      label: t('Catatan Laga', 'Match Study'),
      icon: <Activity className="w-4 h-4" />,
    },
    {
      key: 'LIVE_RECORDER',
      label: t('Input Skor', 'Scorer'),
      icon: <Radio className="w-4 h-4" />,
      isLiveDot: hasLiveMatch,
    },
    {
      key: 'TEAM_SCOUTING',
      label: t('Studi Tim', 'Team Study'),
      icon: <Compass className="w-4 h-4" />,
      badge: bookmarks.length > 0 ? String(bookmarks.length) : undefined,
    },
    {
      key: 'STANDINGS',
      label: t('Klasemen', 'Standings'),
      icon: <Trophy className="w-4 h-4" />,
    },
    {
      key: 'PLAYERS_DATA',
      label: t('Pemain & Data', 'Players & Data'),
      icon: <Award className="w-4 h-4" />,
    },
    {
      key: 'FIP_RULES',
      label: t('Panduan FIP', 'FIP Guide'),
      icon: <Scale className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EC] text-[#17211B]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#1B4232] focus:text-[#F6F3E9] focus:text-xs focus:font-semibold"
      >
        {t('Lewati ke konten utama', 'Skip to main content')}
      </a>

      {/* Clubhouse Header: brand + quick actions, then full-width module rail */}
      <header className="sticky top-0 z-40 border-b border-[#E4DDD1] bg-[#FBF9F4]/92 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 py-3">
            <button
              type="button"
              onClick={() => handleSelectTab('DASHBOARD')}
              className="flex items-center gap-3 text-left min-w-0 cursor-pointer group"
            >
              <BrandMark className="w-10 h-10 shrink-0 transition-transform duration-300 group-hover:-rotate-3" />
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="font-serif-display font-semibold text-[15px] sm:text-lg leading-none tracking-tight text-[#17211B] truncate">
                    Indonesian Padel League
                  </span>
                  <span className="hidden sm:inline-flex font-condensed text-[11px] font-semibold tracking-[0.14em] px-2 py-0.5 rounded-full bg-[#1B4232] text-[#F6F3E9] leading-none">
                    2026
                  </span>
                </span>
                <span className="hidden sm:block text-[11px] text-[#68706A] mt-1 truncate">
                  {t(
                    'Buku catatan pertandingan & ruang belajar taktik klub',
                    'Match notebook & club tactical study room'
                  )}
                </span>
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {hasLiveMatch && (
                <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FBEAE5] text-[#B84A32] eyebrow text-[11px] tracking-[0.12em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C2552F] animate-pulse" />
                  {t('Live', 'Live')}
                </span>
              )}

              <button
                type="button"
                onClick={() => handleSelectTab('LIVE_RECORDER')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#17211B] text-[#F6F3E9] text-xs font-semibold hover:bg-[#1B4232] transition-colors cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{t('Rekam laga', 'Live scorer')}</span>
              </button>

              <div
                role="group"
                aria-label="Language selector"
                className="inline-flex items-center bg-[#EFEAE0] p-0.5 rounded-full border border-[#E0D9CB]"
              >
                <Globe className="w-3 h-3 ml-1.5 mr-0.5 text-[#68706A]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  aria-pressed={lang === 'id'}
                  className={`px-2 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    lang === 'id'
                      ? 'bg-white text-[#17211B] shadow-xs'
                      : 'text-[#68706A] hover:text-[#17211B]'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`px-2 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    lang === 'en'
                      ? 'bg-white text-[#17211B] shadow-xs'
                      : 'text-[#68706A] hover:text-[#17211B]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          <nav
            ref={navRef}
            aria-label="Modul IPL 2026"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-[#EAE4D9] py-2 -mx-1 px-1"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectTab(item.key)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1B4232] text-[#F6F3E9] shadow-sm'
                      : 'text-[#525A54] hover:bg-[#EFEAE0] hover:text-[#17211B]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.isLiveDot && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-[#ECC27A]' : 'bg-[#C2552F]'
                      }`}
                      title={t('Sedang merekam pertandingan', 'Match recording in progress')}
                    />
                  )}
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#E6E0D4] text-[#3E4640]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        id="main-content"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8"
      >
        <div key={activeTab} className="animate-rise">
          {activeTab === 'DASHBOARD' && (
            <DashboardView
              teams={IPL_TEAMS}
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

          {activeTab === 'MATCH_ANALYZER' && (
            <MatchAnalyzerView
              matches={matches}
              selectedMatchId={selectedMatchId}
              onSelectMatchId={setSelectedMatchId}
              teams={IPL_TEAMS}
              bookmarks={bookmarks}
              onAddBookmark={handleAddBookmark}
              onUpdateMatchVideoUrl={handleUpdateMatchVideoUrl}
              onJumpToTeamScouting={(homeId, awayId) => {
                setScoutingTeams({ my: homeId, opp: awayId });
                setActiveTab('TEAM_SCOUTING');
              }}
            />
          )}

          {activeTab === 'LIVE_RECORDER' && (
            <LiveMatchRecorderView
              key={prefilledFixture?.id || 'default-recorder'}
              teams={IPL_TEAMS}
              matches={matches}
              prefilledFixture={prefilledFixture}
              onSaveOrUpdateMatch={handleSaveOrUpdateMatch}
              onOpenMatchAnalysis={(mId) => {
                setSelectedMatchId(mId);
                setActiveTab('MATCH_ANALYZER');
              }}
            />
          )}

          {activeTab === 'TEAM_SCOUTING' && (
            <TeamScoutingView
              teams={IPL_TEAMS}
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
              teams={IPL_TEAMS}
              matches={matches}
              onOpenMatch={(mId) => {
                setSelectedMatchId(mId);
                setActiveTab('MATCH_ANALYZER');
              }}
              onOpenTeamStudy={(teamId) => {
                const other = IPL_TEAMS.find((tm) => tm.id !== teamId)?.id || 'yasika';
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
              teams={IPL_TEAMS}
              onImportMatchesJson={handleImportMatchesJson}
              onResetSeedData={handleResetSeedData}
            />
          )}

          {activeTab === 'FIP_RULES' && (
            <FipRulesGuideView onGoToRecorder={() => setActiveTab('LIVE_RECORDER')} />
          )}
        </div>
      </main>

      {/* Stadium Footer */}
      <footer className="relative overflow-hidden bg-[#122E22] text-[#F6F3E9]">
        <CourtLinesPattern className="pointer-events-none absolute -right-24 -top-24 w-[640px] text-white/[0.07]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 grid gap-8 md:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark className="w-11 h-11" />
              <div>
                <div className="font-serif-display text-xl font-semibold leading-tight">
                  Indonesian Padel League 2026
                </div>
                <div className="eyebrow text-[#ECC27A]/90 mt-0.5">
                  {t('Musim resmi · Okt 2026 – Jan 2027', 'Official season · Oct 2026 – Jan 2027')}
                </div>
              </div>
            </div>
            <p className="text-sm text-[#DCE4DA]/70 max-w-md leading-relaxed">
              {t(
                'Catatan reli per poin, peta lapangan 20×10m & arsip belajar bersama antar klub — diselenggarakan bersama balé by btn.',
                'Point-by-point match logs, 20×10m court mapping & a shared club tactical archive — presented by balé by btn.'
              )}
            </p>
          </div>

          <div>
            <div className="eyebrow text-white/60 mb-3">{t('Jelajahi modul', 'Explore modules')}</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectTab(item.key)}
                  className={`text-left text-sm py-1 transition-colors cursor-pointer ${
                    activeTab === item.key
                      ? 'text-[#ECC27A]'
                      : 'text-[#F6F3E9]/70 hover:text-[#F6F3E9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="relative border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/50">
            <span>© 2026 Indonesian Padel League · balé by btn</span>
            <span className="eyebrow text-[10px] tracking-[0.16em] text-white/40">
              {t('Padel · Data · Taktik', 'Padel · Data · Tactics')}
            </span>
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
