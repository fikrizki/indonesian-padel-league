import React, { useState } from 'react';
import type { Member } from '../data/db';
import { memberProblem } from '../data/syncText';
import { useMembers } from '../data/useMembers';
import { useLanguage } from '../i18n/LanguageContext';

const FIELD =
  'min-h-11 px-3 rounded-xl border border-[#DCD5C7] bg-[#FAF8F4] text-base text-[#1E2420] disabled:opacity-60';
const SOFT = 'min-h-11 px-4 rounded-full bg-[#F3EFE7] text-sm font-semibold hover:bg-[#E6E0D4] cursor-pointer disabled:opacity-50';

/** Superadmin only: who may sign in, and with which role. */
export const UsersView: React.FC<{ me: string | null }> = ({ me }) => {
  const { t, lang } = useLanguage();
  const { members, problem, busy, add, setRole } = useMembers();
  const [removing, setRemoving] = useState<string | null>(null);
  const [done, setDone] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    const email = String(form.get('email')).trim();
    setDone('');
    if (await add(email, String(form.get('password')), form.get('role') as Member['role'])) {
      el.reset();
      setDone(t(`${email} sudah bisa masuk.`, `${email} can sign in now.`));
    }
  };

  const seen = (at: string | null) =>
    at
      ? t('Terakhir masuk ', 'Last signed in ') +
        new Date(at).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
      : t('Belum pernah masuk', 'Never signed in');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <section className="lg:col-span-7 card-human rounded-3xl p-6 sm:p-7">
        <h1 className="font-serif-display text-2xl font-semibold">{t('Pengguna', 'Users')}</h1>
        <p className="mt-1 text-sm text-[#68706A]">
          {t(
            'Admin bisa mencatat laga dan membuka semua analisa. Superadmin juga bisa menghapus laga yang sudah disimpan dan mengatur pengguna. Tanpa akun, orang hanya melihat klasemen, jadwal dan hasil.',
            'Admins can record matches and open every analysis. Superadmins can also delete saved matches and manage users. Without an account, people only see the table, fixtures and results.'
          )}
        </p>
        {problem && (
          <p role="alert" className="mt-4 text-sm font-medium text-[#B84A32]">{memberProblem(t, problem)}</p>
        )}
        {!members && !problem && <p className="mt-4 text-sm text-[#68706A]">{t('Memuat…', 'Loading…')}</p>}
        <ul className="mt-4 divide-y divide-[#F0EBE1]">
          {members?.map((m) => (
            <li key={m.user_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0 text-sm">
                <strong className="block break-all">
                  {m.email} {m.email === me && <span className="font-normal text-[#68706A]">({t('Anda', 'you')})</span>}
                </strong>
                <span className="text-[#68706A]">{seen(m.last_sign_in_at)}</span>
              </span>
              {removing === m.user_id ? (
                <span className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void setRole(m.user_id, 'guest').then(() => setRemoving(null))}
                    className="min-h-11 px-4 rounded-full bg-[#B84A32] text-white text-sm font-semibold hover:bg-[#9E3D28] cursor-pointer disabled:opacity-50"
                  >
                    {t('Ya, cabut akses', 'Yes, remove access')}
                  </button>
                  <button type="button" className={SOFT} onClick={() => setRemoving(null)}>{t('Batal', 'Cancel')}</button>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <select
                    aria-label={t(`Peran ${m.email}`, `Role of ${m.email}`)}
                    value={m.role}
                    disabled={busy}
                    onChange={(e) => void setRole(m.user_id, e.target.value as Member['role'])}
                    className={FIELD}
                  >
                    <option value="admin">Admin</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                  <button type="button" className={SOFT} disabled={busy} onClick={() => setRemoving(m.user_id)}>
                    {t('Cabut akses', 'Remove access')}
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="lg:col-span-5 card-human rounded-3xl p-6 sm:p-7">
        <h2 className="font-serif-display text-xl font-semibold">{t('Tambah pengguna', 'Add a user')}</h2>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-[#525A54]">
            Email
            <input name="email" type="email" required autoComplete="off" className={`${FIELD} mt-1 w-full`} />
          </label>
          <label className="block text-sm font-medium text-[#525A54]">
            {t('Password awal (minimal 8 karakter)', 'First password (at least 8 characters)')}
            <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={`${FIELD} mt-1 w-full`} />
          </label>
          <label className="block text-sm font-medium text-[#525A54]">
            {t('Peran', 'Role')}
            <select name="role" className={`${FIELD} mt-1 w-full`}>
              <option value="admin">Admin</option>
              <option value="superadmin">Superadmin</option>
            </select>
          </label>
          <p className="text-sm text-[#68706A]">
            {t(
              'Berikan password ini langsung ke orangnya. Kalau email sudah terdaftar, password dan perannya diganti.',
              'Give this password to the person yourself. If the email already has an account, its password and role are replaced.'
            )}
          </p>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 px-5 rounded-full bg-[#214232] text-[#FAF8F4] text-sm font-semibold hover:bg-[#183326] disabled:opacity-50 cursor-pointer"
          >
            {busy ? t('Menyimpan…', 'Saving…') : t('Tambah pengguna', 'Add user')}
          </button>
          <p role="status" className="text-sm font-medium text-[#216E4E]">{done}</p>
        </form>
      </section>
    </div>
  );
};
