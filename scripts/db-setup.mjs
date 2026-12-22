// Creates the tables, loads the league data and sets up a scorer account: npm run db:setup
// Passwords are typed here, used once and never stored.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import pg from 'pg';

const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const config = file('src/data/dbConfig.ts');
const api = process.env.VITE_SUPABASE_URL ?? config.match(/https:\/\/[a-z0-9]+\.supabase\.co/)[0];
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? config.match(/sb_publishable_[\w-]+/)[0];
const ref = config.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)[1];
// The direct address is IPv6 only; the session pooler works on every network.
const host = process.env.DB_HOST ?? 'aws-1-ap-northeast-1.pooler.supabase.com';
const local = host === '127.0.0.1';

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
// On a keyboard, Enter pressed before a question is on screen (or pasted along with a password)
// must not count as the answer to it. Piped input is queued instead.
const queue = [];
let waiting = null;
let closed = false;
rl.on('line', (line) => {
  if (waiting) {
    waiting(line);
    waiting = null;
  } else if (!process.stdin.isTTY) queue.push(line);
});
rl.on('close', () => {
  closed = true;
  waiting?.(null);
});
const ask = async (question, secret = false) => {
  process.stdout.write(question);
  hidden = secret;
  const line = queue.length ? queue.shift() : closed ? null : await new Promise((resolve) => (waiting = resolve));
  hidden = false;
  if (secret) process.stdout.write('\n');
  if (line === null) throw new Error('Dibatalkan.');
  return secret ? line : line.trim();
};

const connect = async () => {
  for (let left = 3; left > 0; left--) {
    let password = '';
    while (!password) password = await ask('Password database Supabase (tidak terlihat saat diketik): ', true);
    const db = new pg.Client({
      host, port: Number(process.env.DB_PORT ?? 5432), database: 'postgres', password,
      user: local ? 'postgres' : `postgres.${ref}`, connectionTimeoutMillis: 15_000,
      ssl: local ? false : { ca: file('supabase/supabase-root-2021.crt'), servername: host },
    });
    try {
      await db.connect();
      return db;
    } catch (e) {
      if (e.code !== '28P01') throw e;
      console.log('Password salah.');
    }
  }
  throw new Error('Password salah tiga kali. Atur ulang di dashboard: Project Settings > Database.');
};

const findUser = async (db, email) =>
  (await db.query('select id from auth.users where lower(email) = lower($1)', [email])).rows[0]?.id;

const setupScorer = async (db) => {
  let email = '';
  while (!/^\S+@\S+\.\S+$/.test(email)) {
    email = await ask('\nEmail pencatat skor (ketik "lewati" kalau belum perlu): ');
    if (email.toLowerCase() === 'lewati') {
      return console.log('Dilewati. Jalankan perintah ini lagi kapan saja untuk menambah pencatat.');
    }
  }
  if (!(await findUser(db, email))) {
    let password = '';
    while (password.length < 8) password = await ask('Buat password untuk akun ini (minimal 8 karakter): ', true);
    const res = await fetch(`${api}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: key, 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const { msg, message } = await res.json().catch(() => ({}));
      throw new Error(`Akun belum bisa dibuat: ${msg ?? message ?? res.status}. Data liga sudah terpasang.`);
    }
    await db.query(
      'update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where lower(email) = lower($1)',
      [email]
    );
  }
  const id = await findUser(db, email);
  if (!id) throw new Error('Akun belum bisa dibuat. Data liga sudah terpasang.');
  await db.query('insert into public.scorers (user_id) values ($1) on conflict do nothing', [id]);
  console.log(`${email} sekarang boleh mencatat skor.`);
};

let db;
try {
  db = await connect();
  console.log('Tersambung. Memasang tabel dan data…');
  await db.query(`begin;\n${file('supabase/schema.sql')}\n${file('supabase/seed.sql')}\ncommit;`);
  for (const table of ['teams', 'fixtures', 'results', 'matches']) {
    const { rows } = await db.query(`select count(*)::int as n from public.${table}`);
    console.log(`  ${table}: ${rows[0].n}`);
  }
  await setupScorer(db);
  console.log('\nSELESAI. Database siap dipakai.');
} catch (e) {
  console.error(`\nGAGAL: ${e.message}`);
  process.exitCode = 1;
} finally {
  await db?.end().catch(() => {});
  rl.close();
}
