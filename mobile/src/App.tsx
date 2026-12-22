import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { Home } from './screens/Home';
import { MatchDetail } from './screens/MatchDetail';
import { Players } from './screens/Players';
import { Score } from './screens/Score';
import { Setup } from './screens/Setup';
import { Table, Team } from './screens/Table';
import { isMatchRecord, shareMatches, useMatches } from './store';
import { Icon, Segments, Sheet } from './ui';

const useRoute = () => {
  const read = () => location.hash.replace(/^#/, '') || '/';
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
  const [page = '', id = ''] = useRoute();
  const [menu, setMenu] = useState(false);

  const match = store.matches.find((m) => m.id === id);
  const warning = store.saveFailed && (
    <p className="warning" role="alert">
      {t(
        'Penyimpanan ponsel penuh. Bagikan pertandingan ini sebagai file sebelum menutup aplikasi.',
        'Phone storage is full. Share this match as a file before you close the app.'
      )}
    </p>
  );

  if (page === 'score' && match) return <>{warning}<Score key={match.id} match={match} store={store} /></>;
  if (page === 'match' && match) return <>{warning}<MatchDetail key={match.id} match={match} store={store} /></>;
  if (page === 'new') return <Setup key={id} fixtureId={id} onStart={store.save} />;
  if (page === 'team') return <Team teamId={id} matches={store.matches} />;

  const tabs = [
    ['', t('Pertandingan', 'Matches')],
    ['table', t('Klasemen', 'Table')],
    ['players', t('Pemain', 'Players')],
  ] as const;
  const current = tabs.find(([key]) => key === page) ?? tabs[0];

  return (
    <div className="tabbed">
      <header className="masthead">
        <h1>{current[1]}</h1>
        <button type="button" className="icon-button" onClick={() => setMenu(true)} aria-label={t('Menu', 'Menu')}>
          <Icon name="more" />
        </button>
      </header>
      {warning}
      <main>
        {current[0] === '' && <Home matches={store.matches} />}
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
          'File ini tidak berisi rekaman pertandingan. Pilih file JSON dari Courtside atau aplikasi web IPL.',
          'This file has no match records. Choose a JSON file from Courtside or the IPL web app.'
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
      <h3>{t('Data pertandingan', 'Match data')}</h3>
      <p className="hint">
        {t(
          'Rekaman tersimpan di ponsel ini saja. File JSON bisa dibuka di aplikasi web IPL dan sebaliknya.',
          'Recordings stay on this phone only. JSON files open in the IPL web app, and the other way round.'
        )}
      </p>
      <div className="stack">
        <button
          type="button"
          className="button"
          disabled={!store.own.length}
          onClick={() => shareMatches(store.own, 'ipl-courtside')}
        >
          {t(`Bagikan semua rekaman (${store.own.length})`, `Share all recordings (${store.own.length})`)}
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
    </Sheet>
  );
}
