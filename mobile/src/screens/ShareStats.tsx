import { useState } from 'react';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import type { MatchRecord } from '../../../src/types/padel';
import { canShareFile, downloadFile, shareFile } from '../../../src/utils/shareFile';
import { useStatCard } from '../../../src/utils/useStatCard';
import { Icon, Sheet } from '../ui';

/** Button that shows the match statistics as a picture, ready to send. */
export function ShareStats({ match }: { match: MatchRecord }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  if (!match.points.length) return null;
  return (
    <>
      <button type="button" className="button" onClick={() => setOpen(true)}>
        <Icon name="share" />{t('Bagikan statistik', 'Share stats')}
      </button>
      {open && <Preview match={match} onClose={() => setOpen(false)} />}
    </>
  );
}

function Preview({ match, onClose }: { match: MatchRecord; onClose: () => void }) {
  const { t } = useLanguage();
  const { picture, failed } = useStatCard(match);
  return (
    <Sheet title={t('Bagikan statistik', 'Share stats')} onClose={onClose}>
      {failed ? (
        <p className="problem" role="alert">
          {t('Gambar gagal dibuat. Tutup lalu coba lagi.', 'The picture could not be made. Close this and try again.')}
        </p>
      ) : (
        <div className="stat-card">
          {picture && (
            <img src={picture.url} alt={t('Kartu statistik pertandingan', 'Match statistics card')} />
          )}
        </div>
      )}
      {picture && (
        <div className="stack">
          {canShareFile(picture.file) && (
            <button type="button" className="button primary" onClick={() => shareFile(picture.file)}>
              <Icon name="share" />{t('Bagikan', 'Share')}
            </button>
          )}
          <button type="button" className="button" onClick={() => downloadFile(picture.file)}>
            {t('Unduh gambar', 'Download picture')}
          </button>
        </div>
      )}
    </Sheet>
  );
}
