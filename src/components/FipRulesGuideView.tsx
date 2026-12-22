import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

interface FipRulesGuideViewProps {
  onGoToRecorder: () => void;
}

export const FipRulesGuideView: React.FC<FipRulesGuideViewProps> = ({ onGoToRecorder }) => {
  const { t } = useLanguage();

  const endings = [
    {
      name: t('Pukulan Winner (+1)', 'Winner shot (+1)'),
      short: t('Bola bersih tak terjangkau', 'Clean untouched winner'),
      text: t('Bola memantul sah lalu gagal disentuh lawan: Ace, Smash Por 3 (keluar pagar 3m), Smash Por 4 (melewati kaca 4m), Smash Traída kembali ke area sendiri, Dormilona, maupun pengembalian keluar pintu.', 'The ball bounces legally and goes untouched: Aces, Por 3 smashes out over the 3m side fence, Por 4 over the 4m back glass, Traída bring-backs, Dormilonas, or out-of-court winners.'),
      tone: 'text-win',
    },
    {
      name: t('Kesalahan Sendiri (-1)', 'Unforced error (-1)'),
      short: t('Bola mudah yang terbuang', 'Playable ball missed'),
      text: t('Kehilangan poin pada situasi terkendali: menyangkut di net, memukul langsung ke kaca belakang atau kawat samping tanpa pantul lantai, atau mengenai pagar kawat di sisi lapangan sendiri.', 'Losing a point without extreme pressure: hitting into the net, flying directly into the opponent’s glass or wire mesh on the full, or striking one’s own side wire mesh.'),
      tone: 'text-loss',
    },
    {
      name: t('Error Terpaksa (Netral)', 'Forced error (Neutral)'),
      short: t('Gagal akibat tekanan berat', 'Missed under heavy pressure'),
      text: t('Lawan masih sempat menyentuh bola, namun gagal mengembalikannya karena laju atau putaran bola sangat berat (misalnya blok atas Víbora sudut kaca). Sistem memberi catatan kredit bagi pemain penekan.', 'The defender touches the ball but cannot control the pace, spin, or double-glass bounce. Our scorer credits the attacking player who generated the pressure.'),
      tone: 'text-ivory',
    },
    {
      name: t('Pelanggaran FIP (-1)', 'FIP rule fault (-1)'),
      short: t('Aturan servis & sentuhan', 'Service & technical faults'),
      text: t('Poin hilang karena aturan resmi FIP: Double Fault servis (termasuk servis kena kawat Rule 7e), raket/badan menyentuh net (Rule 13c), bola mengenai tubuh sendiri (Rule 13f), atau pukulan ganda.', 'Points lost to FIP regulations: service Double Faults (including hitting the wire mesh after bounce under Rule 7e), net touches (Rule 13c), body hits (Rule 13f), or double hits.'),
      tone: 'text-ivory',
    },
  ];

  const rules = [
    {
      title: t('Aturan servis, urutan Serve 1–4 & Tie-Break (FIP Rules 6–9)', 'Service rules, Serve 1–4 rotation & Tie-Break (FIP Rules 6–9)'),
      items: [
        [t('Pemilihan manual Serve 1–4 & putaran ulang', 'Manual Serve 1–4 & automatic loop'), t('Pada empat game pertama, urutan servis keempat pemain dipilih secara manual sesuai keputusan masing-masing pasangan. Setelah urutan ke-4 selesai, game ke-5 dan seterusnya otomatis kembali berputar dari pemegang Serve 1.', 'Across the opening four service games, the four servers are chosen manually as each pair decides its order. From Game 5 onward, the rotation automatically loops back from Server 1.')],
        [t('Kaca vs Kawat saat servis (Rule 7e)', 'Glass vs. Wire Mesh on serve (Rule 7e)'), t('Servis wajib dipantulkan di belakang garis dan dipukul di bawah pinggang. Setelah memantul di kotak penerima, bola yang menyentuh kaca samping tetap sah; namun jika menyentuh pagar kawat besi sebelum pantulan kedua, servis tersebut dinyatakan Fault.', 'Serves must bounce behind the line and be struck below waist height. After bouncing in the receiver’s box, hitting the side glass is legal, whereas hitting the metal wire mesh before the second bounce is a Fault.')],
        [t('Rotasi Tie-Break 6–6 (1–2–2–2)', '6–6 Tie-Break rotation (1–2–2–2)'), t('Poin pertama diservis satu kali dari kotak kanan (Deuce). Selanjutnya setiap pemain dalam urutan Serve 1–4 melakukan servis masing-masing dua poin dimulai dari sisi kiri lalu kanan hingga 7 poin (selisih 2).', 'The first point is served once from the right (Deuce) court. Thereafter, players rotate every two points following the Serve 1–4 order, starting from the left court, until 7 points (win by 2).')],
      ],
    },
    {
      title: t('Dinding sendiri, permainan luar pintu & sistem Deuce (Rules 4, 5, 13, 16)', 'Own walls, out-of-court play & Deuce formats (Rules 4, 5, 13, 16)'),
      items: [
        [t('Pantulan kaca sendiri vs kawat sendiri', 'Own glass vs. own wire mesh'), t('Pemain boleh memantulkan bola ke kaca sisi sendiri (Contrapared) untuk menyeberangkan bola. Sebaliknya, jika pukulan menyentuh pagar kawat sisi sendiri, poin langsung menjadi milik lawan.', 'Players may intentionally bounce a ball off their own glass wall (Contrapared) over the net, but hitting their own metal mesh immediately loses the point.')],
        [t('Keluar pintu lapangan (Out-of-Court, Rule 16)', 'Out-of-court recovery (Rule 16)'), t('Bila area luar lapangan memenuhi standar ruang bebas, pemain boleh berlari keluar pintu untuk mengembalikan Smash Por 3 lawan sebelum memantul kedua kali.', 'When exterior clearance is authorized at the venue, players may exit through the side doors to return a Por 3 smash before its second bounce.')],
        [t('Star Point saat 40–40 & pergantian sisi', 'Star Point at 40–40 & change of ends'), t('Liga memakai FIP Star Point: dua kali advantage, lalu pada deuce ketiga satu poin menentukan. Pemain berganti sisi pada akhir game berjumlah ganjil (istirahat & coaching 90 detik) dan tiap 6 poin Tie-Break.', 'The league plays FIP Star Point: two advantages, then one point decides at the third deuce. Players change ends after odd-numbered game totals (90s coaching break) and every 6 Tie-Break points.')],
      ],
    },
  ];

  const extras = [
    [t('Servis pertama vs kedua & formasi', '1st vs. 2nd serve & formations'), t('Mencatat akurasi servis pertama, arah servis (kaca, tengah, badan), jumlah Let, serta pemakaian formasi Australian.', 'Tracks 1st serve percentage, target placement (glass, T-line, body), service lets, and Australian formation usage.')],
    [t('Durasi reli (cepat vs panjang)', 'Rally length phases'), t('Memisahkan kemenangan pada reli cepat (1–4 pukulan), konstruksi (5–8), dan adu ketahanan (9+ pukulan).', 'Breaks down point win rates across quick exchanges (1–4 shots), construction (5–8), and extended 9+ shot rallies.')],
    [t('Penguasaan empat zona lapangan', 'Four tactical court zones'), t('Menghitung efektivitas poin dari depan net, area transisi, pertahanan kaca belakang, hingga aksi keluar pintu.', 'Measures point conversion from the net attack zone, transition area, back-glass defense, and out-of-court play.')],
  ];

  return (
    <div className="space-y-16">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-6xl sm:text-8xl">{t('Panduan FIP', 'FIP guide')}</h1>
          <p className="mt-4 text-lg text-sand">
            {t('Rujukan singkat bagi pencatat skor di tepi lapangan, wasit, maupun staf pelatih agar bahasa statistik yang digunakan seluruh klub peserta seragam dan akurat.', 'A practical reference for courtside scorers, referees, and coaching staff so every club reads match statistics through the same lens.')}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToRecorder}
          className="shrink-0 self-start lg:self-auto min-h-12 px-6 rounded-md bg-gold text-midnight font-semibold hover:bg-gold-light cursor-pointer"
        >
          {t('Buka lembar input skor', 'Open match scorer')}
        </button>
      </header>

      <section>
        <h2 className="font-display text-4xl">
          {t('Empat cara berakhirnya sebuah reli padel', 'Four ways a padel rally ends')}
        </h2>
        <p className="mt-2 max-w-2xl text-sand">
          {t('Membedakan error karena tekanan lawan dari salah sendiri membantu pelatih menilai pemain bertahan secara adil.', 'Separating forced errors from unforced errors helps coaches evaluate defensive players fairly.')}
        </p>
        <dl className="mt-6 border-t border-line divide-y divide-line">
          {endings.map((e) => (
            <div key={e.name} className="py-5 grid gap-x-8 gap-y-2 md:grid-cols-[18rem_1fr]">
              <dt>
                <span className={`block font-display text-3xl ${e.tone}`}>{e.name}</span>
                <span className="text-stone">{e.short}</span>
              </dt>
              <dd className="max-w-[70ch] text-sand">{e.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {rules.map((group) => (
        <section key={group.title}>
          <h2 className="font-display text-4xl max-w-3xl">{group.title}</h2>
          <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-3">
            {group.items.map(([title, text]) => (
              <div key={title} className="border-t border-line pt-4">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sand">{text}</p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="panel p-6 sm:p-8">
        <h2 className="font-display text-3xl max-w-2xl">
          {t('Dimensi data tambahan yang otomatis dihitung untuk tiap tim', 'Additional analytical dimensions tracked automatically for teams')}
        </h2>
        <ul className="mt-4 divide-y divide-line">
          {extras.map(([title, text]) => (
            <li key={title} className="py-4 grid gap-x-8 gap-y-1 md:grid-cols-[18rem_1fr]">
              <strong className="font-semibold">{title}</strong>
              <span className="text-sand">{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
