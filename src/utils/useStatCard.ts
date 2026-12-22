import { useEffect, useState } from 'react';
import { clubLogo } from '../data/clubLogos';
import { useLanguage } from '../i18n/LanguageContext';
import type { MatchRecord } from '../types/padel';
import { drawStatCard, statCard } from './statCard';

/** The picture of a match's statistics, drawn ahead so that sharing can start on the tap itself. */
export function useStatCard(match: MatchRecord) {
  const { t, lang } = useLanguage();
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url = '';
    let stale = false;
    const logos = { home: clubLogo(match.homeTeamId), away: clubLogo(match.awayTeamId) };
    drawStatCard(statCard(match, t), logos).then(
      (file) => {
        if (stale) return;
        url = URL.createObjectURL(file);
        setPicture({ file, url });
      },
      () => !stale && setFailed(true)
    );
    return () => {
      stale = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [match, lang]);
  return { picture, failed };
}
