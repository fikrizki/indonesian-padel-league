import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  CoachStudyBookmark,
  CourtTacticalZone,
  ErrorDirection,
  PointOutcome,
} from '../types/padel';

export type Language = 'id' | 'en';

interface LanguageContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: (idText: string, enText: string) => string;
  formatOutcome: (outcome: PointOutcome) => string;
  formatErrorReason: (err?: ErrorDirection) => string;
  formatZone: (zone: CourtTacticalZone) => string;
  formatBookmarkTag: (tag: CoachStudyBookmark['tag']) => string;
  formatShotGroup: (groupLabel: string) => string;
}

const STORAGE_KEY_LANG = 'ipl_2026_lang_pref';

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LANG);
      if (saved === 'en' || saved === 'id') return saved;
    } catch {
      // Fallback
    }
    return 'id';
  });

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY_LANG, next);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (idText: string, enText: string) => (lang === 'id' ? idText : enText);

  const formatOutcome = (outcome: PointOutcome): string => {
    switch (outcome) {
      case 'WINNER':
        return t('Pukulan Winner', 'Winner shot');
      case 'FORCED_ERROR':
        return t('Error Terpaksa', 'Forced error');
      case 'RULE_FAULT':
        return t('Pelanggaran FIP', 'FIP rule fault');
      case 'UNFORCED_ERROR':
      default:
        return t('Kesalahan Sendiri', 'Unforced error');
    }
  };

  const formatErrorReason = (err?: ErrorDirection): string => {
    if (!err) return '';
    if (lang === 'en') {
      const enMap: Partial<Record<ErrorDirection, string>> = {
        Net: 'Into the net',
        'Out Back': 'Long (back glass)',
        'Out Left': 'Wide left',
        'Out Right': 'Wide right',
        'Own Mesh (Kawat Sendiri)': 'Hit own wire mesh (Rule 13h)',
        'Out Direct Over Fence': 'Direct out over fence',
        'Double Fault: Net': 'Double fault: into net',
        'Double Fault: Out Box': 'Double fault: missed box',
        'Double Fault: Hit Mesh (Rule 7e)': 'Double fault: hit mesh after bounce (Rule 7e)',
        'Double Fault: Foot Fault (Rule 7a)': 'Double fault: foot fault (Rule 7a)',
        'Double Fault: Above Waist (Rule 7b)': 'Double fault: struck above waist (Rule 7b)',
        'Double Bounce (Pantul 2x)': 'Double bounce',
        'Body / Partner Hit (Rule 13f)': 'Ball hit body or partner (Rule 13f)',
        'Net / Post Touch (Rule 13c)': 'Touched net or post (Rule 13c)',
        'Reach Over Net Early (Rule 13d)': 'Struck before crossing net (Rule 13d)',
        'Double Hit / Carry (Rule 13i)': 'Double hit or carry (Rule 13i)',
        'Loose Racket / Strap (Rule 13k)': 'Loose racket or strap (Rule 13k)',
        'Code Violation: Point Penalty': 'Code violation: point penalty',
      };
      return enMap[err] || err;
    }

    const idMap: Partial<Record<ErrorDirection, string>> = {
      Net: 'Sangkut di net',
      'Out Back': 'Keluar kaca belakang',
      'Out Left': 'Keluar sisi kiri',
      'Out Right': 'Keluar sisi kanan',
      'Own Mesh (Kawat Sendiri)': 'Mengenai kawat sendiri (Rule 13h)',
      'Out Direct Over Fence': 'Langsung keluar pagar',
      'Double Fault: Net': 'Double fault: sangkut net',
      'Double Fault: Out Box': 'Double fault: keluar kotak servis',
      'Double Fault: Hit Mesh (Rule 7e)': 'Double fault: kena kawat usai memantul (Rule 7e)',
      'Double Fault: Foot Fault (Rule 7a)': 'Double fault: injak garis (Rule 7a)',
      'Double Fault: Above Waist (Rule 7b)': 'Double fault: di atas pinggang (Rule 7b)',
      'Double Bounce (Pantul 2x)': 'Memantul dua kali',
      'Body / Partner Hit (Rule 13f)': 'Mengenai tubuh / rekan (Rule 13f)',
      'Net / Post Touch (Rule 13c)': 'Menyentuh net / tiang (Rule 13c)',
      'Reach Over Net Early (Rule 13d)': 'Pukul sebelum lewat net (Rule 13d)',
      'Double Hit / Carry (Rule 13i)': 'Pukulan ganda / carry (Rule 13i)',
      'Loose Racket / Strap (Rule 13k)': 'Raket / tali lepas (Rule 13k)',
      'Code Violation: Point Penalty': 'Pelanggaran etik: penalti poin',
    };
    return idMap[err] || err;
  };

  const formatZone = (zone: CourtTacticalZone): string => {
    switch (zone) {
      case 'NET_ZONE':
        return t('Area serang net', 'Net attack zone');
      case 'TRANSITION_ZONE':
        return t('Area transisi', 'Transition zone');
      case 'BACK_DEFENSE':
        return t('Area kaca belakang', 'Back glass defense');
      case 'OUT_OF_COURT':
        return t('Luar pintu (Rule 16)', 'Out-of-court (Rule 16)');
    }
  };

  const formatBookmarkTag = (tag: CoachStudyBookmark['tag']): string => {
    if (lang === 'id') return tag;
    switch (tag) {
      case 'Pola Serangan':
        return 'Attacking pattern';
      case 'Evaluasi Unforced Error':
        return 'Unforced error review';
      case 'Strategi Servis & Return':
        return 'Serve & return tactic';
      case 'Momen Break Point':
        return 'Break point moment';
      case 'Target Kulkas (Isolasi)':
        return 'Player isolation ("Fridge")';
      default:
        return tag;
    }
  };

  const formatShotGroup = (groupLabel: string): string => {
    if (lang === 'id') return groupLabel;
    switch (groupLabel) {
      case 'Overhead & Smash':
        return 'Overheads & Smashes';
      case 'Net & Volley':
        return 'Net & Volleys';
      case 'Dinding, Transisi & Rule 16':
        return 'Walls, Transition & Rule 16';
      case 'Servis, Return & Groundstroke':
        return 'Serve, Return & Groundstrokes';
      default:
        return groupLabel;
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t,
        formatOutcome,
        formatErrorReason,
        formatZone,
        formatBookmarkTag,
        formatShotGroup,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
