import { useState, type FormEvent } from 'react';
import type { Member } from '../../../src/data/db';
import { memberProblem, roleName } from '../../../src/data/syncText';
import { useMembers } from '../../../src/data/useMembers';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import { Segments, Sheet, TopBar } from '../ui';

const ROLES: Array<[Member['role'], string]> = [['admin', 'Admin'], ['superadmin', 'Superadmin']];

/** Superadmin only: who may sign in, and with which role. */
export function Users({ me }: { me: string | null }) {
  const { t } = useLanguage();
  const { members, problem, busy, add, setRole } = useMembers();
  const [editing, setEditing] = useState<Member | null>(null);
  const [removing, setRemoving] = useState(false);
  const [role, setNewRole] = useState<Member['role']>('admin');
  const [done, setDone] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    const email = String(form.get('email')).trim();
    setDone('');
    if (await add(email, String(form.get('password')), role)) {
      el.reset();
      setNewRole('admin');
      setDone(t(`${email} sudah bisa masuk.`, `${email} can sign in now.`));
    }
  };
  const change = async (next: Member['role'] | 'guest') => {
    if (editing && next !== editing.role) await setRole(editing.user_id, next);
    setEditing(null);
  };

  return (
    <div className="page">
      <TopBar title={t('Pengguna', 'Users')} />
      <main>
        <p className="hint">
          {t(
            'Admin bisa mencatat laga dan membuka semua analisa. Superadmin juga bisa menghapus laga yang sudah disimpan dan mengatur pengguna.',
            'Admins can record matches and open every analysis. Superadmins can also delete saved matches and manage users.'
          )}
        </p>
        {problem && <p className="problem" role="alert">{memberProblem(t, problem)}</p>}
        {!members && !problem && <p className="hint">{t('Memuat…', 'Loading…')}</p>}
        <ul className="rows">
          {members?.map((m) => (
            <li key={m.user_id}>
              <button type="button" className="user-row" onClick={() => { setRemoving(false); setEditing(m); }}>
                <span>
                  <b>{m.email}</b>
                  <small>{roleName(t, m.role)}{m.email === me && `, ${t('Anda', 'you')}`}</small>
                </span>
                <span className="link">{t('Ubah', 'Change')}</span>
              </button>
            </li>
          ))}
        </ul>

        <section>
          <h2>{t('Tambah pengguna', 'Add a user')}</h2>
          <form className="stack" onSubmit={submit}>
            <label>Email<input name="email" type="email" required autoComplete="off" /></label>
            <label>
              {t('Password awal (minimal 8 karakter)', 'First password (at least 8 characters)')}
              <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
            </label>
            <Segments label={t('Peran', 'Role')} value={role} options={ROLES} onChange={setNewRole} />
            <p className="hint">
              {t(
                'Berikan password ini langsung ke orangnya. Kalau email sudah terdaftar, password dan perannya diganti.',
                'Give this password to the person yourself. If the email already has an account, its password and role are replaced.'
              )}
            </p>
            <button type="submit" className="button primary" disabled={busy}>
              {busy ? t('Menyimpan…', 'Saving…') : t('Tambah pengguna', 'Add user')}
            </button>
            <p className="hint" role="status">{done}</p>
          </form>
        </section>
      </main>

      {editing && (
        <Sheet title={removing ? t('Cabut akses?', 'Remove access?') : t('Ubah peran', 'Change role')} onClose={() => setEditing(null)}>
          <p>{editing.email}</p>
          <div className="stack">
            {removing ? (
              <>
                <button type="button" className="button danger" disabled={busy} onClick={() => void change('guest')}>
                  {t('Ya, cabut akses', 'Yes, remove access')}
                </button>
                <button type="button" className="button" onClick={() => setRemoving(false)}>{t('Kembali', 'Go back')}</button>
              </>
            ) : (
              <>
                <Segments label={t('Peran', 'Role')} value={editing.role} options={ROLES} onChange={(r) => void change(r)} />
                <button type="button" className="button danger" disabled={busy} onClick={() => setRemoving(true)}>
                  {t('Cabut akses', 'Remove access')}
                </button>
              </>
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}
