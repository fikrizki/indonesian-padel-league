import { useEffect, useRef, useState, type FormEvent } from 'react';
import { hasDatabase, signIn, signOut, useLeague } from '../../src/data/db';
import { isMatchRecord } from '../../src/data/matchStore';
import { roleName, signInProblem, syncText } from '../../src/data/syncText';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { Home } from './screens/Home';
import { MatchDetail } from './screens/MatchDetail';
import { Players } from './screens/Players';
import { Score } from './screens/Score';
import { Setup } from './screens/Setup';
import { Table, Team } from './screens/Table';
import { Users } from './screens/Users';
import { shareMatches, useMatches } from './store';
import { Icon, Segments, Sheet } from './ui';

const useRoute = () => {
  const read = () => location.hash.replace(/^#/, '');
  const [path, setPath] = useState(read);
  useEffect(() => {
    const on = () => {
      setPath(read());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return path.split('/').filter(Boolean).map(decodeURIComponent);
};

export type Store = ReturnType<typeof useMatches>;

export function App() {
  const { t } = useLanguage();
  const store = useMatches();
  useLeague(); // Club names and colours are read all over; redraw everything when they change.
  const [page = '', id = ''] = useRoute();
  const [menu, setMenu] = useState(false);
  const guest = store.account.role === 'guest';

  const match = store.matches.find((m) => m.id === id);
  const warning = store.saveFailed && (
    <p className="warning" role="alert">
      {t(
        'Penyimpanan ponsel penuh. Bagikan pertandingan ini sebagai file sebelum menutup aplikasi.',
        'Phone storage is full. Share this match as a file before you close the app.'
      )}
    </p>
  );

  if (!guest) {
    if (match && (page === 'score' || match.undecided)) return <>{warning}<Score key={match.id} match={match} store={store} /></>;
    if (match && page === 'match') return <>{warning}<MatchDetail key={match.id} match={match} store={store} /></>;
    if (page === 'new') return <Setup key={id} fixtureId={id} onStart={store.save} />;
    if (page === 'users' && store.account.role === 'superadmin') return <Users me={store.account.email} />;
  }
  if (page === 'team') return <Team teamId={id} matches={store.matches} guest={guest} />;

  const tabs: Array<[string, string]> = [
    ['', t('Pertandingan', 'Matches')],
    ['table', t('Klasemen', 'Table')],
  ];
  // Guests came for the table, so it is their first page.
  if (guest) tabs.reverse();
  else tabs.push(['players', t('Pemain', 'Players')]);
  const waiting = guest ? store.dirty.size : store.waiting;
  const current = (location.hash && tabs.find(([key]) => key === page)) || tabs[0];

  return (
    <div className="tabbed">
      <header className="masthead">
        <h1>{current[0] === '' ? <>Midnight<span className="outlined">Stats</span></> : current[1]}</h1>
        <button type="button" className="icon-button" onClick={() => setMenu(true)} aria-label={t('Menu', 'Menu')}>
          <Icon name="more" />
        </button>
      </header>
      {warning}
      <main>
        {hasDatabase && (guest || (current[0] === '' && waiting > 0)) && (
          <button type="button" className="sync-note" onClick={() => setMenu(true)}>
            {syncText(t, store.status, waiting, store.account)}
            {guest && !store.account.email && <b>{t('Masuk', 'Sign in')}</b>}
          </button>
        )}
        {current[0] === '' && <Home matches={store.matches} guest={guest} />}
        {current[0] === 'table' && <Table matches={store.matches} />}
        {current[0] === 'players' && <Players matches={store.matches} />}
      </main>
      <nav className="tabs" aria-label={t('Navigasi utama', 'Main')}>
        {tabs.map(([key, label]) => (
          <a key={key} href={`#/${key}`} aria-current={current[0] === key ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {menu && <Menu store={store} onClose={() => setMenu(false)} />}
    </div>
  );
}

function Menu({ store, onClose }: { store: Store; onClose: () => void }) {
  const { t, lang, setLang } = useLanguage();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const read = async (f?: File) => {
    if (!f) return;
    try {
      const data: unknown = JSON.parse(await f.text());
      const valid = (Array.isArray(data) ? data : [data]).filter(isMatchRecord);
      if (!valid.length) throw new Error('no matches');
      store.importMany(valid);
      setMessage(t(`${valid.length} pertandingan dimuat.`, `${valid.length} matches loaded.`));
    } catch {
      setMessage(
        t(
          'File ini tidak berisi rekaman pertandingan. Pilih file JSON dari MidnightStats.',
          'This file has no match records. Choose a JSON file from MidnightStats.'
        )
      );
    }
  };

  return (
    <Sheet title={t('Pengaturan', 'Settings')} onClose={onClose}>
      <h3>{t('Bahasa', 'Language')}</h3>
      <Segments
        label={t('Bahasa', 'Language')}
        value={lang}
        options={[['id', 'Indonesia'], ['en', 'English']]}
        onChange={setLang}
      />
      {hasDatabase && <Account store={store} onLeave={onClose} />}
      {store.account.role !== 'guest' && <>
      <h3>{t('Data pertandingan', 'Match data')}</h3>
      <p className="hint">
        {!hasDatabase && t('Rekaman tersimpan di ponsel ini saja. ', 'Recordings stay on this phone only. ')}
        {t(
          'File JSON bisa dibuka di MidnightStats versi web dan sebaliknya.',
          'JSON files open in MidnightStats on the web, and the other way round.'
        )}
      </p>
      <div className="stack">
        <button
          type="button"
          className="button"
          disabled={!store.matches.length}
          onClick={() => shareMatches(store.matches, 'midnightstats')}
        >
          {t(`Bagikan semua rekaman (${store.matches.length})`, `Share all recordings (${store.matches.length})`)}
        </button>
        <button type="button" className="button" onClick={() => file.current?.click()}>
          {t('Muat file JSON', 'Load a JSON file')}
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void read(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      <p role="status" className="hint">{message}</p>
      </>}
    </Sheet>
  );
}

function Account({ store, onLeave }: { store: Store; onLeave: () => void }) {
  const { t } = useLanguage();
  const { email, role } = store.account;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setProblem('');
    const result = await signIn(String(form.get('email')).trim(), String(form.get('password')));
    setBusy(false);
    if (result !== 'ok') setProblem(signInProblem(t, result));
  };

  return (
    <>
      <h3>{t('Akun', 'Account')}</h3>
      <p className="hint" role="status">{syncText(t, store.status, role === 'guest' ? store.dirty.size : store.waiting, store.account)}</p>
      {email ? (
        <div className="stack">
          <p>{email}{role !== 'guest' && `, ${roleName(t, role)}`}</p>
          {role === 'superadmin' && <a className="button" href="#/users" onClick={onLeave}>{t('Kelola pengguna', 'Manage users')}</a>}
          <button type="button" className="button" onClick={() => void signOut()}>{t('Keluar', 'Sign out')}</button>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <label>Email<input name="email" type="email" required autoComplete="username" /></label>
          <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
          {problem && <p className="problem" role="alert">{problem}</p>}
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? t('Memeriksa…', 'Checking…') : t('Masuk', 'Sign in')}
          </button>
        </form>
      )}
    </>
  );
}
