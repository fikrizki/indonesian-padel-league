import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { hasDatabase } from '../data/db';
import { useLanguage } from '../i18n/LanguageContext';
import type { MatchRecord } from '../types/padel';

const ACTION = 'inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-full text-sm font-semibold cursor-pointer transition-colors';

/** Button that deletes a recorded match, after asking once. */
export function DeleteMatch({ match, onDelete, className }: { match: MatchRecord; onDelete: () => void; className: string }) {
  const { t } = useLanguage();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAsking(true)} className={className}>
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> {t('Hapus laga', 'Delete match')}
      </button>
      {asking && <Confirm match={match} onDelete={onDelete} onClose={() => setAsking(false)} />}
    </>
  );
}

function Confirm({ match, onDelete, onClose }: { match: MatchRecord; onDelete: () => void; onClose: () => void }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="delete-match-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-left text-[#1E2420] backdrop:bg-black/45"
    >
      <div className="p-6 space-y-4">
        <h2 id="delete-match-title" className="font-serif-display text-xl font-semibold">
          {t('Hapus laga ini?', 'Delete this match?')}
        </h2>
        <p className="text-sm text-[#525A54] leading-relaxed">
          <strong className="block text-[#1E2420]">{match.homeTeamName} vs {match.awayTeamName}</strong>
          {match.status === 'LIVE' && t('Laga ini masih berlangsung. ', 'This match is still being played. ')}
          {hasDatabase
            ? t(
                `${match.points.length} poin akan hilang dari database dan semua perangkat, dan tidak bisa dikembalikan.`,
                `${match.points.length} points will be gone from the database and every device for good.`
              )
            : t(
                `${match.points.length} poin akan hilang dari perangkat ini, dan tidak bisa dikembalikan.`,
                `${match.points.length} points will be gone from this device for good.`
              )}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={`${ACTION} border border-[#DCD5C7] hover:bg-[#F3EFE7]`} onClick={onClose}>
            {t('Batal', 'Cancel')}
          </button>
          <button type="button" className={`${ACTION} bg-[#B84A32] text-white hover:bg-[#9E3D28]`} onClick={onDelete}>
            {t('Hapus laga', 'Delete match')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
