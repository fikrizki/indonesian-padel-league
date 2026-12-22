import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { MatchRecord } from '../types/padel';
import { canShareFile, downloadFile, shareFile } from '../utils/shareFile';
import { useStatCard } from '../utils/useStatCard';

/** Button that shows the match statistics as a picture, ready to send. */
export function ShareStats({ match, className }: { match: MatchRecord; className: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  if (!match.points.length) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> {t('Bagikan statistik', 'Share stats')}
      </button>
      {open && <Preview match={match} onClose={() => setOpen(false)} />}
    </>
  );
}

const ACTION =
  'inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-full text-sm font-semibold cursor-pointer transition-colors';
const PRIMARY = `${ACTION} bg-[#214232] text-[#FAF8F4] hover:bg-[#183326]`;
const PLAIN = `${ACTION} border border-[#DCD5C7] bg-white text-[#1E2420] hover:bg-[#F3EFE7]`;

function Preview({ match, onClose }: { match: MatchRecord; onClose: () => void }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const { picture, failed } = useStatCard(match);
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);

  const copy = (file: File) =>
    navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]).then(
      () => setCopied('yes'),
      () => setCopied('no')
    );
  const sharing = picture && canShareFile(picture.file);

  return (
    <dialog
      ref={dialog}
      aria-label={t('Bagikan statistik', 'Share stats')}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] rounded-3xl bg-white p-0 text-left text-[#1E2420] backdrop:bg-black/45"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-display text-xl font-semibold">{t('Bagikan statistik', 'Share stats')}</h2>
          <button
            type="button"
            aria-label={t('Tutup', 'Close')}
            onClick={onClose}
            className="grid place-items-center w-11 h-11 -mr-2 rounded-full hover:bg-[#F3EFE7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {failed ? (
          <p role="alert" className="text-sm text-[#B84A32]">
            {t('Gambar gagal dibuat. Tutup lalu coba lagi.', 'The picture could not be made. Close this and try again.')}
          </p>
        ) : (
          <div className="mx-auto aspect-[4/5] max-h-[58dvh] rounded-lg overflow-hidden bg-[#10294a]">
            {picture && (
              <img
                src={picture.url}
                alt={t('Kartu statistik pertandingan', 'Match statistics card')}
                className="w-full h-full"
              />
            )}
          </div>
        )}
        {picture && (
          <div className="flex flex-wrap justify-center gap-2">
            {sharing && (
              <button type="button" className={PRIMARY} onClick={() => shareFile(picture.file)}>
                <Share2 className="w-4 h-4" /> {t('Bagikan', 'Share')}
              </button>
            )}
            <button type="button" className={sharing ? PLAIN : PRIMARY} onClick={() => downloadFile(picture.file)}>
              <Download className="w-4 h-4" /> {t('Unduh', 'Download')}
            </button>
            {'ClipboardItem' in window && (
              <button type="button" className={PLAIN} onClick={() => copy(picture.file)}>
                {copied === 'yes' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied === 'yes' ? t('Tersalin', 'Copied') : t('Salin gambar', 'Copy picture')}
              </button>
            )}
          </div>
        )}
        {copied === 'no' && (
          <p role="alert" className="text-sm text-center text-[#B84A32]">
            {t('Browser menolak menyalin. Pakai Unduh.', 'The browser refused to copy. Use Download.')}
          </p>
        )}
      </div>
    </dialog>
  );
}
