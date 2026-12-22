import React, { useRef, useState } from 'react';
import { CircleUser, X } from 'lucide-react';
import { signIn, signOut, type Account } from '../data/db';
import type { MatchState } from '../data/matchStore';
import { roleName, signInProblem, syncText } from '../data/syncText';
import { useLanguage } from '../i18n/LanguageContext';

const PRIMARY =
  'min-h-11 px-5 rounded-md bg-gold text-midnight text-sm font-semibold hover:bg-gold-light disabled:opacity-50 cursor-pointer';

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
        className="relative shrink-0 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-md border border-edge bg-night text-xs font-semibold text-ivory hover:bg-line cursor-pointer"
      >
        <CircleUser className="w-4 h-4" aria-hidden="true" />
        <span className={user ? 'max-sm:sr-only' : ''}>{user ? roleName(t, account.role) : t('Masuk', 'Sign in')}</span>
        {(trouble || !guest) && (
          <span
            className={`w-2 h-2 rounded-full ${trouble ? 'bg-loss' : 'bg-win'}`}
            aria-hidden="true"
          />
        )}
      </button>

      <dialog
        ref={dialog}
        aria-label={t('Akun', 'Account')}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-night p-0 text-ivory backdrop:bg-black/45"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl">{t('Akun', 'Account')}</h2>
            <button
              type="button"
              aria-label={t('Tutup', 'Close')}
              onClick={() => dialog.current?.close()}
              className="grid place-items-center w-11 h-11 -mr-2 rounded-md hover:bg-line cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p role="status" className="text-sm text-sand">{text}</p>
          {user ? (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0">
                <strong className="block truncate">{user}</strong>
                <span className="text-stone">{roleName(t, account.role)}</span>
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="min-h-11 px-4 rounded-md bg-line font-semibold hover:bg-raise cursor-pointer"
              >
                {t('Keluar', 'Sign out')}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              {(['email', 'password'] as const).map((name) => (
                <label key={name} className="block text-sm font-medium text-sand">
                  {name === 'email' ? 'Email' : 'Password'}
                  <input
                    name={name}
                    type={name}
                    required
                    autoComplete={name === 'email' ? 'username' : 'current-password'}
                    className="mt-1 w-full min-h-11 px-3 rounded-xl border border-edge bg-dusk text-base text-ivory"
                  />
                </label>
              ))}
              {problem && <p role="alert" className="text-sm font-medium text-loss">{problem}</p>}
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
