// Creates the tables, loads the league data and sets up the superadmin account: npm run db:setup
// Passwords are typed here, used once and never stored.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import pg from 'pg';

const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const config = file('src/data/dbConfig.ts');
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

const setupSuperadmin = async (db) => {
  let email = '';
  while (!/^\S+@\S+\.\S+$/.test(email)) {
    email = await ask('\nEmail superadmin (ketik "lewati" kalau belum perlu): ');
    if (email.toLowerCase() === 'lewati') {
      return console.log('Dilewati. Jalankan "npm run db:setup -- superadmin" kapan saja.');
    }
  }
  let password = '';
  while (password.length < 8) password = await ask('Password baru untuk akun ini (minimal 8 karakter): ', true);
  await db.query('select private.save_account($1, $2, $3)', [email, password, 'superadmin']);
  console.log(`${email} sekarang superadmin. Pengguna lain ditambahkan lewat menu Pengguna di aplikasi.`);
};

let db;
try {
  db = await connect();
  console.log('Tersambung. Memasang tabel dan data…');
  await db.query(`begin;\n${file('supabase/schema.sql')}\n${file('supabase/seed.sql')}\ncommit;`);
  for (const table of ['teams', 'matches']) {
    const { rows } = await db.query(`select count(*)::int as n from public.${table}`);
    console.log(`  ${table}: ${rows[0].n}`);
  }
  console.log('Mengambil data dari SkorApp…');
  try {
    await db.query('select private.sync_skorapp(true)');
    const { rows } = await db.query(
      `select jsonb_array_length(data -> 'matches') as n,
         jsonb_array_length(jsonb_path_query_array(data, '$.matches[*] ? (@.finished == true)')) as done
       from public.skorapp where id = 'ipl'`
    );
    console.log(`  SkorApp: ${rows[0].n} pertandingan, ${rows[0].done} selesai. Dicek otomatis setiap 2 menit.`);
  } catch (e) {
    console.log(`  SkorApp belum bisa diambil (${e.message}). Dicoba lagi otomatis setiap 2 menit.`);
  }
  // Running this again to update the tables should not ask about accounts.
  const { rows: chiefs } = await db.query(
    "select u.email from public.scorers s join auth.users u on u.id = s.user_id where s.role = 'superadmin' order by 1"
  );
  if (chiefs.length) console.log(`  Superadmin: ${chiefs.map((c) => c.email).join(', ')}`);
  if (!chiefs.length || process.argv.includes('superadmin')) await setupSuperadmin(db);
  console.log('\nSELESAI. Database siap dipakai.');
} catch (e) {
  console.error(`\nGAGAL: ${e.message}`);
  process.exitCode = 1;
} finally {
  await db?.end().catch(() => {});
  rl.close();
}
