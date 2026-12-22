import React, { useRef, useState } from 'react';
import { CircleUser, X } from 'lucide-react';
import { signIn, signOut, type Account } from '../data/db';
import type { MatchState } from '../data/matchStore';
import { roleName, signInProblem, syncText } from '../data/syncText';
import { useLanguage } from '../i18n/LanguageContext';

const PRIMARY =
  'min-h-11 px-5 rounded-full bg-[#214232] text-[#FAF8F4] text-sm font-semibold hover:bg-[#183326] disabled:opacity-50 cursor-pointer';

/** Header button for signing in, which also shows whether recordings reached the database. */
export const DatabaseButton: React.FC<{ state: MatchState; account: Account }> = ({ state, account }) => {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const user = account.email;
  const guest = account.role === 'guest';
  const waiting = guest ? state.dirty.size : state.waiting;
  const trouble = waiting > 0 && (guest || ['offline', 'denied', 'rejected'].includes(state.status));
  const text = syncText(t, state.status, waiting, account);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setProblem('');
    const result = await signIn(String(form.get('email')).trim(), String(form.get('password')));
    setBusy(false);
    if (result === 'ok') dialog.current?.close();
    else setProblem(signInProblem(t, result));
  };

  return (
    <>
      <button
        type="button"
        title={text}
        onClick={() => dialog.current?.showModal()}
        className="relative shrink-0 inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full border border-[#DCD5C7] bg-white text-xs font-semibold text-[#1E2420] hover:bg-[#F3EFE7] cursor-pointer"
      >
        <CircleUser className="w-3.5 h-3.5" aria-hidden="true" />
        {user ? roleName(t, account.role) : t('Masuk', 'Sign in')}
        {(trouble || !guest) && (
          <span
            className={`w-2 h-2 rounded-full ${trouble ? 'bg-[#C85A32]' : 'bg-[#216E4E]'}`}
            aria-hidden="true"
          />
        )}
      </button>

      <dialog
        ref={dialog}
        aria-label={t('Akun', 'Account')}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-[#1E2420] backdrop:bg-black/45"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-semibold">{t('Akun', 'Account')}</h2>
            <button
              type="button"
              aria-label={t('Tutup', 'Close')}
              onClick={() => dialog.current?.close()}
              className="grid place-items-center w-11 h-11 -mr-2 rounded-full hover:bg-[#F3EFE7] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p role="status" className="text-sm text-[#525A54]">{text}</p>
          {user ? (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0">
                <strong className="block truncate">{user}</strong>
                <span className="text-[#68706A]">{roleName(t, account.role)}</span>
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="min-h-11 px-4 rounded-full bg-[#F3EFE7] font-semibold hover:bg-[#E6E0D4] cursor-pointer"
              >
                {t('Keluar', 'Sign out')}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              {(['email', 'password'] as const).map((name) => (
                <label key={name} className="block text-sm font-medium text-[#525A54]">
                  {name === 'email' ? 'Email' : 'Password'}
                  <input
                    name={name}
                    type={name}
                    required
                    autoComplete={name === 'email' ? 'username' : 'current-password'}
                    className="mt-1 w-full min-h-11 px-3 rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] text-base text-[#1E2420]"
                  />
                </label>
              ))}
              {problem && <p role="alert" className="text-sm font-medium text-[#B84A32]">{problem}</p>}
              <button type="submit" disabled={busy} className={PRIMARY}>
                {busy ? t('Memeriksa…', 'Checking…') : t('Masuk', 'Sign in')}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
};
