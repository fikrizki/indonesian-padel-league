import React from 'react';
import { ArrowRight, BookOpen, Check, RefreshCw, Scale, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { CourtLinesPattern } from './Brand';

interface FipRulesGuideViewProps {
  onGoToRecorder: () => void;
}

export const FipRulesGuideView: React.FC<FipRulesGuideViewProps> = ({ onGoToRecorder }) => {
  const { t } = useLanguage();

  return (
    <div className="space-y-8">
      {/* Stadium Rules Handbook Hero */}
      <section className="hero-stadium rounded-[28px] p-6 sm:p-9">
        <CourtLinesPattern className="pointer-events-none absolute -right-16 -top-6 w-[560px] text-white/[0.08]" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-1.5 eyebrow text-[#ECC27A]">
              <Scale className="w-3.5 h-3.5" />
              <span>
                {t(
                  'Panduan aturan International Padel Federation (FIP) & pembacaan data',
                  'International Padel Federation (FIP) rules & analytics handbook'
                )}
              </span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-[42px] font-semibold text-[#F6F3E9] leading-[1.08]">
              {t('Memahami bagaimana setiap poin ', 'Understanding how every point is ')}
              <span className="italic text-[#ECC27A]">
                {t('dimenangkan, hilang, dan dicatat.', 'won, lost, and recorded.')}
              </span>
            </h1>
            <p className="text-sm text-[#DCE4DA]/75 leading-relaxed max-w-2xl">
              {t(
                'Rujukan singkat bagi pencatat skor di tepi lapangan, wasit, maupun staf pelatih agar bahasa statistik yang digunakan seluruh klub peserta seragam dan akurat.',
                'A practical reference for courtside scorers, referees, and coaching staff so every club reads match statistics through the same lens.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToRecorder}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#ECC27A] text-[#17211B] font-bold text-xs hover:bg-[#F3D598] transition-colors cursor-pointer"
          >
            <span>{t('Buka lembar input skor', 'Open match scorer')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4 Ways a Rally Ends */}
      <section className="card-human rounded-3xl p-6 sm:p-7 space-y-5">
        <div>
          <div className="eyebrow text-[#216E4E]">{t('Dasar statistik', 'Statistics foundation')}</div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
            {t('Empat cara berakhirnya sebuah reli padel', 'Four ways a padel rally ends')}
          </h2>
          <p className="text-xs sm:text-sm text-[#68706A] mt-1">
            {t(
              'Membedakan error karena tekanan lawan dari salah sendiri membantu pelatih menilai pemain bertahan secara adil.',
              'Separating forced errors from unforced errors helps coaches evaluate defensive players fairly.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="bg-[#F3F8F5] border border-[#D4E4DA] rounded-2xl p-5 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#216E4E] text-white text-[11px] font-semibold">
              {t('Pukulan Winner (+1)', 'Winner shot (+1)')}
            </span>
            <div className="font-serif-display font-semibold text-base text-[#1E2420]">
              {t('Bola bersih tak terjangkau', 'Clean untouched winner')}
            </div>
            <p className="text-[#4A524C] leading-relaxed">
              {t(
                'Bola memantul sah lalu gagal disentuh lawan: Ace, Smash Por 3 (keluar pagar 3m), Smash Por 4 (melewati kaca 4m), Smash Traída kembali ke area sendiri, Dormilona, maupun pengembalian keluar pintu.',
                'The ball bounces legally and goes untouched: Aces, Por 3 smashes out over the 3m side fence, Por 4 over the 4m back glass, Traída bring-backs, Dormilonas, or out-of-court winners.'
              )}
            </p>
          </div>

          <div className="bg-[#F3F7FA] border border-[#D5E2EC] rounded-2xl p-5 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#2B6CB0] text-white text-[11px] font-semibold">
              {t('Error Terpaksa (Netral)', 'Forced error (Neutral)')}
            </span>
            <div className="font-serif-display font-semibold text-base text-[#1E2420]">
              {t('Gagal akibat tekanan berat', 'Missed under heavy pressure')}
            </div>
            <p className="text-[#4A524C] leading-relaxed">
              {t(
                'Lawan masih sempat menyentuh bola, namun gagal mengembalikannya karena laju atau putaran bola sangat berat (misalnya blok atas Víbora sudut kaca). Sistem memberi catatan kredit bagi pemain penekan.',
                'The defender touches the ball but cannot control the pace, spin, or double-glass bounce. Our scorer credits the attacking player who generated the pressure.'
              )}
            </p>
          </div>

          <div className="bg-[#FBF5F3] border border-[#EEDAD3] rounded-2xl p-5 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#B84A32] text-white text-[11px] font-semibold">
              {t('Kesalahan Sendiri (-1)', 'Unforced error (-1)')}
            </span>
            <div className="font-serif-display font-semibold text-base text-[#1E2420]">
              {t('Bola mudah yang terbuang', 'Playable ball missed')}
            </div>
            <p className="text-[#4A524C] leading-relaxed">
              {t(
                'Kehilangan poin pada situasi terkendali: menyangkut di net, memukul langsung ke kaca belakang atau kawat samping tanpa pantul lantai, atau mengenai pagar kawat di sisi lapangan sendiri.',
                'Losing a point without extreme pressure: hitting into the net, flying directly into the opponent’s glass or wire mesh on the full, or striking one’s own side wire mesh.'
              )}
            </p>
          </div>

          <div className="bg-[#F8F5FA] border border-[#E3DAE8] rounded-2xl p-5 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#6B4683] text-white text-[11px] font-semibold">
              {t('Pelanggaran FIP (-1)', 'FIP rule fault (-1)')}
            </span>
            <div className="font-serif-display font-semibold text-base text-[#1E2420]">
              {t('Aturan servis & sentuhan', 'Service & technical faults')}
            </div>
            <p className="text-[#4A524C] leading-relaxed">
              {t(
                'Poin hilang karena aturan resmi FIP: Double Fault servis (termasuk servis kena kawat Rule 7e), raket/badan menyentuh net (Rule 13c), bola mengenai tubuh sendiri (Rule 13f), atau pukulan ganda.',
                'Points lost to FIP regulations: service Double Faults (including hitting the wire mesh after bounce under Rule 7e), net touches (Rule 13c), body hits (Rule 13f), or double hits.'
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Key FIP Rules Two-Column Editorial */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="card-human rounded-3xl p-6 sm:p-7 space-y-4">
          <h2 className="font-serif-display text-lg font-semibold text-[#1E2420] flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#214232]" />
            <span>
              {t(
                'Aturan servis, urutan Serve 1–4 & Tie-Break (FIP Rules 6–9)',
                'Service rules, Serve 1–4 rotation & Tie-Break (FIP Rules 6–9)'
              )}
            </span>
          </h2>

          <ul className="space-y-3.5 text-xs sm:text-sm text-[#4A524C] leading-relaxed">
            <li>
              <strong className="text-[#1E2420]">
                {t('Pemilihan manual Serve 1–4 & putaran ulang:', 'Manual Serve 1–4 & automatic loop:')}
              </strong>{' '}
              {t(
                'Pada empat game pertama, urutan servis keempat pemain dipilih secara manual sesuai keputusan masing-masing pasangan. Setelah urutan ke-4 selesai, game ke-5 dan seterusnya otomatis kembali berputar dari pemegang Serve 1.',
                'Across the opening four service games, the four servers are chosen manually as each pair decides its order. From Game 5 onward, the rotation automatically loops back from Server 1.'
              )}
            </li>
            <li>
              <strong className="text-[#1E2420]">
                {t('Kaca vs Kawat saat servis (Rule 7e):', 'Glass vs. Wire Mesh on serve (Rule 7e):')}
              </strong>{' '}
              {t(
                'Servis wajib dipantulkan di belakang garis dan dipukul di bawah pinggang. Setelah memantul di kotak penerima, bola yang menyentuh kaca samping tetap sah; namun jika menyentuh pagar kawat besi sebelum pantulan kedua, servis tersebut dinyatakan Fault.',
                'Serves must bounce behind the line and be struck below waist height. After bouncing in the receiver’s box, hitting the side glass is legal, whereas hitting the metal wire mesh before the second bounce is a Fault.'
              )}
            </li>
            <li>
              <strong className="text-[#1E2420]">
                {t('Rotasi Tie-Break 6–6 (1–2–2–2):', '6–6 Tie-Break rotation (1–2–2–2):')}
              </strong>{' '}
              {t(
                'Poin pertama diservis satu kali dari kotak kanan (Deuce). Selanjutnya setiap pemain dalam urutan Serve 1–4 melakukan servis masing-masing dua poin dimulai dari sisi kiri lalu kanan hingga 7 poin (selisih 2).',
                'The first point is served once from the right (Deuce) court. Thereafter, players rotate every two points following the Serve 1–4 order, starting from the left court, until 7 points (win by 2).'
              )}
            </li>
          </ul>
        </section>

        <section className="card-human rounded-3xl p-6 sm:p-7 space-y-4">
          <h2 className="font-serif-display text-lg font-semibold text-[#1E2420] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#214232]" />
            <span>
              {t(
                'Dinding sendiri, permainan luar pintu & sistem Deuce (Rules 4, 5, 13, 16)',
                'Own walls, out-of-court play & Deuce formats (Rules 4, 5, 13, 16)'
              )}
            </span>
          </h2>

          <ul className="space-y-3.5 text-xs sm:text-sm text-[#4A524C] leading-relaxed">
            <li>
              <strong className="text-[#1E2420]">
                {t('Pantulan kaca sendiri vs kawat sendiri:', 'Own glass vs. own wire mesh:')}
              </strong>{' '}
              {t(
                'Pemain boleh memantulkan bola ke kaca sisi sendiri (Contrapared) untuk menyeberangkan bola. Sebaliknya, jika pukulan menyentuh pagar kawat sisi sendiri, poin langsung menjadi milik lawan.',
                'Players may intentionally bounce a ball off their own glass wall (Contrapared) over the net, but hitting their own metal mesh immediately loses the point.'
              )}
            </li>
            <li>
              <strong className="text-[#1E2420]">
                {t('Keluar pintu lapangan (Out-of-Court · Rule 16):', 'Out-of-court recovery (Rule 16):')}
              </strong>{' '}
              {t(
                'Bila area luar lapangan memenuhi standar ruang bebas, pemain boleh berlari keluar pintu untuk mengembalikan Smash Por 3 lawan sebelum memantul kedua kali.',
                'When exterior clearance is authorized at the venue, players may exit through the side doors to return a Por 3 smash before its second bounce.'
              )}
            </li>
            <li>
              <strong className="text-[#1E2420]">
                {t('Pilihan format 40–40 & pergantian sisi:', '40–40 formats & change of ends:')}
              </strong>{' '}
              {t(
                'Mendukung Advantage, Punto de Oro (penerima memilih sisi kiri atau kanan), serta Star Point. Pemain berganti sisi pada akhir game berjumlah ganjil (istirahat & coaching 90 detik) dan tiap 6 poin Tie-Break.',
                'Supports Advantage, Golden Point (receivers choose left or right side), and Star Point. Players change ends after odd-numbered game totals (90s coaching break) and every 6 Tie-Break points.'
              )}
            </li>
          </ul>
        </section>
      </div>

      {/* Analytics Dimensions Added */}
      <section className="card-human rounded-3xl p-6 sm:p-7 space-y-4">
        <h2 className="font-serif-display text-lg font-semibold text-[#1E2420] flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#214232]" />
          <span>
            {t(
              'Dimensi data tambahan yang otomatis dihitung untuk tiap tim',
              'Additional analytical dimensions tracked automatically for teams'
            )}
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            {
              title: t('Servis pertama vs kedua & formasi', '1st vs. 2nd serve & formations'),
              desc: t(
                'Mencatat akurasi servis pertama, arah servis (kaca, tengah, badan), jumlah Let, serta pemakaian formasi Australian.',
                'Tracks 1st serve percentage, target placement (glass, T-line, body), service lets, and Australian formation usage.'
              ),
            },
            {
              title: t('Durasi reli (cepat vs panjang)', 'Rally length phases'),
              desc: t(
                'Memisahkan kemenangan pada reli cepat (1–4 pukulan), konstruksi (5–8), dan adu ketahanan (9+ pukulan).',
                'Breaks down point win rates across quick exchanges (1–4 shots), construction (5–8), and extended 9+ shot rallies.'
              ),
            },
            {
              title: t('Penguasaan empat zona lapangan', 'Four tactical court zones'),
              desc: t(
                'Menghitung efektivitas poin dari depan net, area transisi, pertahanan kaca belakang, hingga aksi keluar pintu.',
                'Measures point conversion from the net attack zone, transition area, back-glass defense, and out-of-court play.'
              ),
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-4 space-y-1.5"
            >
              <div className="font-semibold text-sm text-[#1E2420] flex items-center gap-2">
                <Check className="w-4 h-4 text-[#216E4E] shrink-0" />
                <span>{item.title}</span>
              </div>
              <p className="text-[#525A54] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
