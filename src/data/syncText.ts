import type { SyncStatus } from './matchStore';
import type { SignInResult } from './db';

type T = (id: string, en: string) => string;

/** One plain sentence on where the recordings are. */
export function syncText(t: T, status: SyncStatus, waiting: number, user: string | null): string {
  if (!user) {
    return waiting
      ? t(
          `${waiting} laga hanya ada di perangkat ini. Masuk untuk mengirimnya ke database.`,
          `${waiting} ${waiting === 1 ? 'match is' : 'matches are'} only on this device. Sign in to send to the database.`
        )
      : t('Masuk untuk mencatat laga ke database.', 'Sign in to record matches in the database.');
  }
  if (status === 'denied') {
    return t(
      'Akun ini tidak diizinkan menulis. Keluar, lalu masuk lagi atau hubungi pengelola database.',
      'This account may not write. Sign out and in again, or ask whoever runs the database.'
    );
  }
  if (status === 'rejected') {
    return t(
      `Database menolak ${waiting} laga. Datanya masih aman di perangkat ini.`,
      `The database refused ${waiting} ${waiting === 1 ? 'match' : 'matches'}. The data is still safe on this device.`
    );
  }
  if (status === 'offline') {
    return waiting
      ? t(
          `Tidak ada koneksi. ${waiting} laga menunggu dan terkirim otomatis nanti.`,
          `No connection. ${waiting} ${waiting === 1 ? 'match is' : 'matches are'} waiting and will be sent automatically.`
        )
      : t(
          'Database belum bisa dibaca. Data terakhir di perangkat ini tetap tampil.',
          'The database cannot be read right now. The last data on this device is still shown.'
        );
  }
  return waiting
    ? t(`Mengirim ${waiting} laga…`, `Sending ${waiting} ${waiting === 1 ? 'match' : 'matches'}…`)
    : t('Semua laga tersimpan di database.', 'All matches are saved in the database.');
}

export function signInProblem(t: T, result: Exclude<SignInResult, 'ok'>): string {
  return {
    wrong: t('Email atau password salah.', 'Wrong email or password.'),
    'not-scorer': t(
      'Akun ini belum diizinkan mencatat laga. Tambahkan ke tabel scorers di Supabase.',
      'This account is not allowed to record matches yet. Add it to the scorers table in Supabase.'
    ),
    offline: t('Database tidak bisa dihubungi. Coba lagi.', 'Could not reach the database. Try again.'),
  }[result];
}
