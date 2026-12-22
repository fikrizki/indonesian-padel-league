import type { SyncStatus } from './matchStore';
import type { Account, MemberProblem, Role, SignInResult } from './db';

type T = (id: string, en: string) => string;

/** One plain sentence on where the recordings are. */
export function syncText(t: T, status: SyncStatus, waiting: number, { email, role }: Account): string {
  if (role === 'guest') {
    if (waiting) {
      return t(
        `${waiting} laga hanya ada di perangkat ini. Masuk untuk melanjutkan atau mengirimnya.`,
        `${waiting} ${waiting === 1 ? 'match is' : 'matches are'} only on this device. Sign in to continue or send.`
      );
    }
    return email
      ? t(
          'Akun ini tidak punya akses. Minta superadmin untuk mengaktifkannya.',
          'This account has no access. Ask a superadmin to turn it on.'
        )
      : t(
          'Tamu bisa melihat klasemen, jadwal dan hasil. Masuk untuk mencatat laga dan membuka analisa.',
          'Guests can see the table, fixtures and results. Sign in to record matches and open the analysis.'
        );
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
    'no-access': t(
      'Akun ini belum diberi akses. Minta superadmin untuk mengaktifkannya.',
      'This account has no access yet. Ask a superadmin to turn it on.'
    ),
    offline: t('Database tidak bisa dihubungi. Coba lagi.', 'Could not reach the database. Try again.'),
  }[result];
}

export const roleName = (t: T, role: Role): string =>
  role === 'superadmin' ? 'Superadmin' : role === 'admin' ? 'Admin' : t('Tamu', 'Guest');

export function memberProblem(t: T, problem: MemberProblem): string {
  return {
    'last-superadmin': t('Harus ada minimal satu superadmin. Jadikan orang lain superadmin dulu.', 'There must be at least one superadmin. Make someone else superadmin first.'),
    'bad-email': t('Alamat email ini tidak benar.', 'This email address is not right.'),
    'bad-password': t('Password harus 8 sampai 72 karakter.', 'The password must have 8 to 72 characters.'),
    denied: t('Hanya superadmin yang bisa mengatur pengguna.', 'Only a superadmin can manage users.'),
    offline: t('Belum berhasil. Cek koneksi, lalu coba lagi.', 'That did not work. Check the connection and try again.'),
  }[problem];
}
