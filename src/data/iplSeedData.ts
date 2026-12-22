import type {
  ClubTeam,
  CoachStudyBookmark,
  CourtSlot,
  ErrorDirection,
  MatchPointEvent,
  MatchRecord,
  MatchSlotPlayer,
  ShotType,
  SkorAppMatchResult,
  TeamSide,
  UpcomingLeagueFixture,
} from '../types/padel';

/**
 * 10 Official Clubs extracted strictly from https://event.skorapp.id/matches?id=ipl
 * Zero fabricated fields (no invented coach names, mottos, founded years, or assumed cities).
 */
export const IPL_TEAMS: ClubTeam[] = [
  {
    id: 'aubry',
    name: 'AUBRY PADEL INDONESIA',
    monogram: 'AP',
    primaryColor: '#059669',
    menRoster: [
      'Miguel Melero Bernal',
      'Mario Harley Alibasa',
      'Iqbal Bilal Saputra',
      'Anak Agung Ngurah Adyasmaka Wibawa',
      'Ramdhan Wahyu Sangaji',
      'Muhammad Rafly',
      'Rafly Feby Putra Tri Prasetyo',
      'Tiago Ezequiel Vallejos',
      "Achad Imam Ma'ruf",
      'Anggi Ervian Kurnia Adi',
    ],
    womenRoster: [
      'Vivien Silfany',
      'Karyn Emeralda',
      'Alba Gallardo Salvado',
      'Kae Takumoto',
      'Novela Rezha Millenia Putria',
    ],
    officialMen: { rank: 1, totalPlay: 14, wins: 12, losses: 2, points: 38, matchDiff: 18, setDiff: 33 },
    officialWomen: { rank: 1, totalPlay: 15, wins: 13, losses: 2, points: 39, matchDiff: 11, setDiff: 22 },
  },
  {
    id: 'rosiade',
    name: 'ROSIADE PADEL CLUB',
    monogram: 'RP',
    primaryColor: '#1D4ED8',
    menRoster: [
      'Ivan Montes Balleste',
      'Arturo Miguel Hernando Nunez',
      'Juan Carlos Gama Gonzalez',
      'Jones Pratama',
      'Mario Yohakim Prayanto',
      'Michael Robert Alvianto',
      'Muhammad Al Furqan',
      'I Putu Anandana Adi Guna',
      'Ahmad Maulana Baidzuri',
      'Mazza Hadaduzzikra',
      'Muhammad Tito Zuhda Irhami',
      'Zar Lasahido',
    ],
    womenRoster: [
      'Carla Serrano Gonzalez',
      'Jessy Priskilla Rompies',
      'Alba Vazquez Gracia',
      'Irma Elita Eviana',
      'Ni Nyoman Sri Maryati',
    ],
    officialMen: { rank: 2, totalPlay: 13, wins: 11, losses: 2, points: 35, matchDiff: 21, setDiff: 30 },
    officialWomen: { rank: 3, totalPlay: 13, wins: 10, losses: 3, points: 30, matchDiff: 7, setDiff: 13 },
  },
  {
    id: 'dewa',
    name: 'DEWA UNITED PADEL BANTEN',
    monogram: 'DU',
    primaryColor: '#B45309',
    menRoster: [
      'Diego Gil Batista',
      'Sunu Wahyu Trijati',
      'Bryan Husin',
      'Bagas Pratama Saputra',
      'Michael Leonard Sungkono',
      'Athallah Firdianto',
      'Giovanni Wijaya',
      'Muhammad Rayhan Hannafi',
      'Yoga Argi Saputra',
    ],
    womenRoster: [
      'Sandra Bellver Fructuoso',
      'Ni Putu Armini',
      'Kholisa Siti Maisaroh',
    ],
    officialMen: { rank: 3, totalPlay: 13, wins: 8, losses: 5, points: 28, matchDiff: 14, setDiff: 29 },
    officialWomen: { rank: 2, totalPlay: 14, wins: 11, losses: 3, points: 33, matchDiff: 8, setDiff: 17 },
  },
  {
    id: 'aas',
    name: 'AAS PADEL TEAM',
    monogram: 'AP',
    primaryColor: '#0F172A',
    menRoster: [
      'Pablo Pasto Landaburu',
      'Daniel Martin Moya',
      'Reno Sultan Maulana Putra Adji',
      'Afullah Muhsyarif',
      'Muh Rezky Jabir',
      'Taufik Tri Wahyuda',
      'Dzaky Faturrahman',
      'Muhammad Hidayatul Rezky Djufri',
      'Muhammad Nuzhul Patoreang',
      'Raid Rahmat Laleno',
    ],
    womenRoster: [
      'Ceres Linan Ramirez',
      'Nailah Safinah',
      'Febyaro Ribby Santara',
      'Nurhadanah Salsabila Rinwar',
      'Nurul Fatimah Yusran',
      'Samantha Gabrielle Nauli',
    ],
    officialMen: { rank: 4, totalPlay: 12, wins: 9, losses: 3, points: 28, matchDiff: 6, setDiff: 10 },
    officialWomen: { rank: 8, totalPlay: 13, wins: 3, losses: 10, points: 9, matchDiff: -7, setDiff: -13 },
  },
  {
    id: 'yasika',
    name: 'YASIKA PADEL CLUB',
    monogram: 'YP',
    primaryColor: '#059669',
    menRoster: [
      'Made Eskar Bholenath Revilla',
      'Irfandi Hendrawan',
      'Marc Bernils Garcia',
      'Ignacio Sager Nagel',
      'David Quiros Peiro',
      'Christian Alvin Edison',
      'Neils Koesoemahadi',
      'Indra Wahyu Anshari',
      'Ahmad Fadil Aarafi Jufri',
      'Kenneth Legacy Yesyurun',
      'Raphael Dandi Perwira Paska',
      'Stefano Wirawan',
    ],
    womenRoster: [
      'Elisabet Nogueras Lorenz',
      'Fitriana Sabrina',
      'Fitriani Sabatini',
      'Fadona Titalyana',
      'Rebecca Allen',
    ],
    officialMen: { rank: 5, totalPlay: 11, wins: 8, losses: 3, points: 26, matchDiff: 9, setDiff: 16 },
    officialWomen: { rank: 5, totalPlay: 10, wins: 6, losses: 4, points: 18, matchDiff: 2, setDiff: 5 },
  },
  {
    id: 'asc',
    name: 'ASC PADEL TEAM',
    monogram: 'AP',
    primaryColor: '#4F46E5',
    menRoster: [
      'Jose Antonio Arcos Del Valle',
      'Pablo Arcos Del Valle',
      'Armando Charisma Soemarno',
      'Giorgio A Soemarno',
      'Rafael Jose Soesilo',
      'Ali Harsya Rusmiputro',
      'Bagus Laksono Setyadi',
      'Farrel Zuhdi Nanda Wahyudi',
      'Hadimastika Karsito Putro',
      'Moch. Rafi Abdillah',
      'Much Lutvi BP',
      'Rifqi Choiroer Rijal',
      'Rindosa Wijaya',
    ],
    womenRoster: [
      'Rida Andriana Prisilia',
      'Oxi Gravitas Putri',
      'Alba Gallardo Salvado',
      'Arrum Damarsari',
      'Feity Lesmana',
      'Karyna Alesha',
    ],
    officialMen: { rank: 6, totalPlay: 15, wins: 6, losses: 9, points: 26, matchDiff: -1, setDiff: 2 },
    officialWomen: { rank: 7, totalPlay: 14, wins: 5, losses: 9, points: 15, matchDiff: -4, setDiff: -9 },
  },
  {
    id: 'blacksteel',
    name: 'BLACKSTEEL PADEL',
    monogram: 'BP',
    primaryColor: '#1E293B',
    menRoster: [
      'Eduard Altimires',
      'Adria Mercadal',
      'Atev Figosutansyah',
      'Rezel Kala Mornee Kanigoro',
      'Yogi Ardiansyah',
      'Lutfi Anggara',
      'Muhammad Nendi Novatino',
      'M. Nurizscky Maulana Hamzah',
      'Mazza Hadaduzzikra',
      'Muhammad Tito Zuhda Irhami',
      'Angga Saputra',
      'James Rio Sasuwuk',
    ],
    womenRoster: [
      'Albina Khabibulina',
      'Beatrice Gumulya',
      'Shandy Gumulya',
      'Zahwa Dwi Septi',
    ],
    officialMen: { rank: 7, totalPlay: 13, wins: 5, losses: 8, points: 18, matchDiff: -9, setDiff: -10 },
    officialWomen: { rank: 4, totalPlay: 13, wins: 10, losses: 3, points: 30, matchDiff: 7, setDiff: 13 },
  },
  {
    id: 'exodia',
    name: 'EXODIA',
    monogram: 'E',
    primaryColor: '#7C3AED',
    menRoster: [
      'Carlos Perez Cabeza',
      'Pol Alsina Escala',
      'David Agung Susanto',
      'Anthony Susanto',
      'Arjuna Wijaya Putra',
      'Muhammad Ridho Santoso',
      'I Gede Agus Wiratama',
      'Ferdiansya Tri Pamungkas',
      'Caesar Okta Jauzaa',
      'Daffa Arifin Rohman',
      'Joey Wiryawan',
      'Muhammad Revan Al Kautsar',
      'Suhardika Rizqi Mahendra',
    ],
    womenRoster: [
      'Christine Caroline Watupongoh',
      'Sharon Cornelia Watupongoh',
      'Tami Grende',
    ],
    officialMen: { rank: 8, totalPlay: 13, wins: 3, losses: 10, points: 15, matchDiff: -11, setDiff: -23 },
    officialWomen: { rank: 6, totalPlay: 13, wins: 5, losses: 8, points: 15, matchDiff: -3, setDiff: -6 },
  },
  {
    id: 'belio',
    name: 'BELIO MIDNIGHT BORNEO',
    monogram: 'BM',
    primaryColor: '#EA580C',
    menRoster: [
      'Bagus Angga Boedy Pradewa',
      'Tio Juliandi Hutauruk',
      'Saul Serna Rafael',
      'Nanda Wijaya',
      'Fauzan Maulana',
      'Ammar Dzakwan',
      'Yoga Pinasatria',
      'Zar Lasahido',
      'Akbar Hidayat',
      'Faisal Pratama Afandi',
      'Kasejendra Dhewanata',
      'M. Nurizscky Maulana Hamzah',
      'Madhiva Ananda Syahmir',
      'Muhamad Rafi Syarahil',
    ],
    womenRoster: [
      'Alejandra Aygues',
      'Maria Valladares',
      'Angelica Wiratama',
      'Bella Ayu Septiani',
      'Bellaluna Ardelia Syahputri',
      'Cartika Wisesha Dewi Lestari',
      'Nahla Aufa Dhia Ulhaq',
    ],
    officialMen: { rank: 9, totalPlay: 11, wins: 1, losses: 10, points: 8, matchDiff: -20, setDiff: -38 },
    officialWomen: { rank: 9, totalPlay: 12, wins: 2, losses: 10, points: 6, matchDiff: -8, setDiff: -16 },
  },
  {
    id: 'onic',
    name: 'ONIC PADEL',
    monogram: 'OP',
    primaryColor: '#CA8A04',
    menRoster: [
      'Jose Antonio Macia Herrera',
      'Fernado Julianta Bangun',
      'Arya Manishaq Sutrisno',
      'Gerry',
      'Akses Dwiki Pamundi',
      'Patrick Theodore Tjandra',
      'Bagas Arkananta Putra Jati',
      'Damar Nirwa Sita Putrajati',
      'Maxved Fitky Gotami',
      'Rifqy Sukma Ramadhan',
    ],
    womenRoster: [
      'Marcela Malinda',
      'Zelda Gracia Muttaqin',
      'Valerie Priscilla Susanto',
    ],
    officialMen: { rank: 10, totalPlay: 13, wins: 1, losses: 12, points: 7, matchDiff: -27, setDiff: -49 },
    officialWomen: { rank: 10, totalPlay: 13, wins: 0, losses: 13, points: 0, matchDiff: -13, setDiff: -26 },
  },
];

/**
 * Verbatim Match Results extracted from https://event.skorapp.id/matches?id=ipl
 * Strictly set scores & player pairs only — clearly distinguished from PadlStats point-by-point logs!
 */
export const SKORAPP_VERIFIED_RESULTS: SkorAppMatchResult[] = [
  {
    id: 'skor-r1-t1',
    round: 'ROUND 1',
    division: 'IPL - Men',
    tieLabel: 'TIE 1',
    homeTeamId: 'onic',
    homeTeamName: 'ONIC PADEL',
    homePair: 'Arya Manishaq Sutrisno / Gerry',
    awayTeamId: 'blacksteel',
    awayTeamName: 'BLACKSTEEL PADEL',
    awayPair: 'Atev Figosutansyah / Rezel Kala Mornee Kanigoro',
    setsScoreLabel: '3–6, 3–6',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r1-t2',
    round: 'ROUND 1',
    division: 'IPL - Men',
    tieLabel: 'TIE 2',
    homeTeamId: 'onic',
    homeTeamName: 'ONIC PADEL',
    homePair: 'Jose Antonio Macia Herrera / Fernado Julianta Bangun',
    awayTeamId: 'blacksteel',
    awayTeamName: 'BLACKSTEEL PADEL',
    awayPair: 'Eduard Altimires / Yogi Ardiansyah',
    setsScoreLabel: '6–7, 2–6',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r1-t3',
    round: 'ROUND 1',
    division: 'IPL - Men',
    tieLabel: 'TIE 3',
    homeTeamId: 'onic',
    homeTeamName: 'ONIC PADEL',
    homePair: 'Akses Dwiki Pamundi / Patrick Theodore Tjandra',
    awayTeamId: 'blacksteel',
    awayTeamName: 'BLACKSTEEL PADEL',
    awayPair: 'Lutfi Anggara / Muhammad Nendi Novatino',
    setsScoreLabel: '2–6, 6–4, 4–6',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r2-t1',
    round: 'ROUND 2',
    division: 'IPL - Men',
    tieLabel: 'TIE 1',
    homeTeamId: 'yasika',
    homeTeamName: 'YASIKA PADEL CLUB',
    homePair: 'Neils Koesoemahadi / Indra Wahyu Anshari',
    awayTeamId: 'rosiade',
    awayTeamName: 'ROSIADE PADEL CLUB',
    awayPair: 'Jones Pratama / Mario Yohakim Prayanto',
    setsScoreLabel: '3–6, 1–6',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r2-t2',
    round: 'ROUND 2',
    division: 'IPL - Men',
    tieLabel: 'TIE 2',
    homeTeamId: 'yasika',
    homeTeamName: 'YASIKA PADEL CLUB',
    homePair: 'Marc Bernils Garcia / Made Eskar Bholenath Revilla',
    awayTeamId: 'rosiade',
    awayTeamName: 'ROSIADE PADEL CLUB',
    awayPair: 'Ivan Montes Balleste / Michael Robert Alvianto',
    setsScoreLabel: '6–3, 7–5',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r2-t3',
    round: 'ROUND 2',
    division: 'IPL - Men',
    tieLabel: 'TIE 3',
    homeTeamId: 'yasika',
    homeTeamName: 'YASIKA PADEL CLUB',
    homePair: 'Irfandi Hendrawan / Christian Alvin Edison',
    awayTeamId: 'rosiade',
    awayTeamName: 'ROSIADE PADEL CLUB',
    awayPair: 'Muhammad Al Furqan / I Putu Anandana Adi Guna',
    setsScoreLabel: '7–6, 6–3',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r52-t1',
    round: 'ROUND 52',
    division: 'IPL - Men',
    tieLabel: 'TIE 1',
    homeTeamId: 'aas',
    homeTeamName: 'AAS PADEL TEAM',
    homePair: 'Afullah Muhsyarif / Reno Sultan Maulana Putra Adji',
    awayTeamId: 'exodia',
    awayTeamName: 'EXODIA',
    awayPair: 'Arjuna Wijaya Putra / Muhammad Ridho Santoso',
    setsScoreLabel: '6–4, 7–6',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r52-t2',
    round: 'ROUND 52',
    division: 'IPL - Men',
    tieLabel: 'TIE 2',
    homeTeamId: 'aas',
    homeTeamName: 'AAS PADEL TEAM',
    homePair: 'Pablo Pasto Landaburu / Muh Rezky Jabir',
    awayTeamId: 'exodia',
    awayTeamName: 'EXODIA',
    awayPair: 'Carlos Perez Cabeza / Anthony Susanto',
    setsScoreLabel: '3–6, 6–7',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r52-t3',
    round: 'ROUND 52',
    division: 'IPL - Men',
    tieLabel: 'TIE 3',
    homeTeamId: 'aas',
    homeTeamName: 'AAS PADEL TEAM',
    homePair: 'Taufik Tri Wahyuda / Dzaky Faturrahman',
    awayTeamId: 'exodia',
    awayTeamName: 'EXODIA',
    awayPair: 'I Gede Agus Wiratama / Ferdiansya Tri Pamungkas',
    setsScoreLabel: '6–2, 6–2',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r53-t1',
    round: 'ROUND 53',
    division: 'IPL - Men',
    tieLabel: 'TIE 1',
    homeTeamId: 'aubry',
    homeTeamName: 'AUBRY PADEL INDONESIA',
    homePair: 'Iqbal Bilal Saputra / Anak Agung Ngurah Adyasmaka Wibawa',
    awayTeamId: 'belio',
    awayTeamName: 'BELIO MIDNIGHT BORNEO',
    awayPair: 'Tio Juliandi Hutauruk / Bagus Angga Boedy Pradewa',
    setsScoreLabel: '6–3, 6–2',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r53-t2',
    round: 'ROUND 53',
    division: 'IPL - Men',
    tieLabel: 'TIE 2',
    homeTeamId: 'aubry',
    homeTeamName: 'AUBRY PADEL INDONESIA',
    homePair: 'Miguel Melero Bernal / Mario Harley Alibasa',
    awayTeamId: 'belio',
    awayTeamName: 'BELIO MIDNIGHT BORNEO',
    awayPair: 'Fauzan Maulana / Ammar Dzakwan',
    setsScoreLabel: '6–0, 6–0',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r53-t3',
    round: 'ROUND 53',
    division: 'IPL - Men',
    tieLabel: 'TIE 3',
    homeTeamId: 'aubry',
    homeTeamName: 'AUBRY PADEL INDONESIA',
    homePair: 'Ramdhan Wahyu Sangaji / Muhammad Rafly',
    awayTeamId: 'belio',
    awayTeamName: 'BELIO MIDNIGHT BORNEO',
    awayPair: 'Nanda Wijaya / Yoga Pinasatria',
    setsScoreLabel: '7–6, 5–7, 7–5',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r1-w',
    round: 'ROUND 1',
    division: 'IPL - Women',
    tieLabel: 'Women Double',
    homeTeamId: 'onic',
    homeTeamName: 'ONIC PADEL',
    homePair: 'Marcela Malinda / Zelda Gracia Muttaqin',
    awayTeamId: 'blacksteel',
    awayTeamName: 'BLACKSTEEL PADEL',
    awayPair: 'Albina Khabibulina / Shandy Gumulya',
    setsScoreLabel: '0–6, 2–6',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r2-w',
    round: 'ROUND 2',
    division: 'IPL - Women',
    tieLabel: 'Women Double',
    homeTeamId: 'yasika',
    homeTeamName: 'YASIKA PADEL CLUB',
    homePair: 'Elisabet Nogueras Lorenz / Fitriana Sabrina',
    awayTeamId: 'rosiade',
    awayTeamName: 'ROSIADE PADEL CLUB',
    awayPair: 'Carla Serrano Gonzalez / Jessy Priskilla Rompies',
    setsScoreLabel: '5–7, 3–6',
    winnerSide: 'AWAY',
  },
  {
    id: 'skor-r4-w',
    round: 'ROUND 4',
    division: 'IPL - Women',
    tieLabel: 'Women Double',
    homeTeamId: 'yasika',
    homeTeamName: 'YASIKA PADEL CLUB',
    homePair: 'Fitriana Sabrina / Fitriani Sabatini',
    awayTeamId: 'dewa',
    awayTeamName: 'DEWA UNITED PADEL BANTEN',
    awayPair: 'Ni Putu Armini / Kholisa Siti Maisaroh',
    setsScoreLabel: '6–1, 6–2',
    winnerSide: 'HOME',
  },
  {
    id: 'skor-r6-w',
    round: 'ROUND 6',
    division: 'IPL - Women',
    tieLabel: 'Women Double',
    homeTeamId: 'yasika',
    homeTeamName: 'YASIKA PADEL CLUB',
    homePair: 'Fitriani Sabatini / Elisabet Nogueras Lorenz',
    awayTeamId: 'aas',
    awayTeamName: 'AAS PADEL TEAM',
    awayPair: 'Nailah Safinah / Ceres Linan Ramirez',
    setsScoreLabel: '6–1, 6–3',
    winnerSide: 'HOME',
  },
];

// Real Unplayed Upcoming Fixtures from https://event.skorapp.id/matches?id=ipl (Rounds 67+)
export const UPCOMING_IPL_FIXTURES: UpcomingLeagueFixture[] = [
  { id: 'up-r67-m', round: 'ROUND 67', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'aubry', awayTeamId: 'blacksteel' },
  { id: 'up-r68-m', round: 'ROUND 68', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'yasika', awayTeamId: 'belio' },
  { id: 'up-r69-m', round: 'ROUND 69', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'blacksteel', awayTeamId: 'yasika' },
  { id: 'up-r70-m', round: 'ROUND 70', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'belio', awayTeamId: 'blacksteel' },
  { id: 'up-r71-m', round: 'ROUND 71', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'aas', awayTeamId: 'rosiade' },
  { id: 'up-r73-m', round: 'ROUND 73', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'asc', awayTeamId: 'exodia' },
  { id: 'up-r74-m', round: 'ROUND 74', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'onic', awayTeamId: 'rosiade' },
  { id: 'up-r80-m', round: 'ROUND 80', division: 'IPL - Men', tieLabel: 'TIE 1', homeTeamId: 'exodia', awayTeamId: 'dewa' },
];

/**
 * ALL 189 VERBATIM LOGGED POINTS extracted directly from:
 * https://padlstats.com/view-match/ab139ee9-da71-436d-8597-8f6bb97b278b
 * Ordered reverse-chronologically from #207 (top) down to #3 (bottom), reversed below into chronological #3 -> #207.
 */
const VERBATIM_PADLSTATS_189_RAW = `
#207|02:37:43|UE|Tio Juliandi Hutauruk|Bajada|Net|HOME->AWAY|S3|G6
#206|02:37:19|WINNER|Tio Juliandi Hutauruk|Smash for 3|-|HOME->HOME|S3|G6
#205|02:37:01|UE|Made Eskar Bholenath Revilla|Chikita|Net|AWAY->HOME|S3|G6
#204|02:36:37|UE|Bagus Angga Boedy Pradewa|Smash|Out Back|HOME->AWAY|S3|G6
#203|02:36:19|WINNER|Made Eskar Bholenath Revilla|Backhand|-|AWAY->AWAY|S3|G6
#202|02:35:40|UE|Tio Juliandi Hutauruk|Lob|Out Right|HOME->AWAY|S3|G6
#201|02:34:52|WINNER|Made Eskar Bholenath Revilla|Smash for 3|-|AWAY->AWAY|S3|G5
#200|02:34:35|WINNER|Made Eskar Bholenath Revilla|Smash|-|AWAY->AWAY|S3|G5
#199|02:34:06|UE|Tio Juliandi Hutauruk|Bajada|Net|HOME->AWAY|S3|G5
#198|02:33:13|UE|Tio Juliandi Hutauruk|Service Return|Out Back|HOME->AWAY|S3|G5
#196|02:32:45|UE|Made Eskar Bholenath Revilla|Forehand|Net|AWAY->HOME|S3|G4
#195|02:31:57|WINNER|Bagus Angga Boedy Pradewa|Vibora|-|HOME->HOME|S3|G4
#194|02:31:09|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S3|G4
#193|02:30:44|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S3|G4
#192|02:30:35|WINNER|Made Eskar Bholenath Revilla|Bajada|-|AWAY->AWAY|S3|G4
#191|02:29:47|UE|Bagus Angga Boedy Pradewa|Backhand Volley|Net|HOME->AWAY|S3|G4
#190|02:29:20|UE|Made Eskar Bholenath Revilla|Lob|Out Back|AWAY->HOME|S3|G4
#189|02:29:03|UE|Tio Juliandi Hutauruk|Forehand Volley|Net|HOME->AWAY|S3|G4
#188|02:28:30|UE|Tio Juliandi Hutauruk|Service Return|Net|HOME->AWAY|S3|G3
#187|02:28:18|WINNER|Made Eskar Bholenath Revilla|Smash for 3|-|AWAY->AWAY|S3|G3
#186|02:28:04|UE|Irfandi Hendrawan|Forehand Volley|Net|AWAY->HOME|S3|G3
#185|02:27:38|WINNER|Irfandi Hendrawan|Smash for 3|-|AWAY->AWAY|S3|G3
#184|02:27:28|UE|Tio Juliandi Hutauruk|Service Return|Net|HOME->AWAY|S3|G3
#183|02:27:13|UE|Bagus Angga Boedy Pradewa|Bajada|Out Back|HOME->AWAY|S3|G2
#182|02:26:43|UE|Irfandi Hendrawan|Service Return|Net|AWAY->HOME|S3|G2
#181|02:26:07|WINNER|Made Eskar Bholenath Revilla|Vibora|-|AWAY->AWAY|S3|G2
#180|02:25:25|UE|Bagus Angga Boedy Pradewa|Vibora|Net|HOME->AWAY|S3|G2
#179|02:24:57|UE|Bagus Angga Boedy Pradewa|Forehand Volley|Out Left|HOME->AWAY|S3|G2
#178|02:24:31|WINNER|Bagus Angga Boedy Pradewa|Smash for 3|-|HOME->HOME|S3|G2
#177|02:23:55|UE|Tio Juliandi Hutauruk|Smash|Out Back|HOME->AWAY|S3|G1
#176|02:23:05|WINNER|Irfandi Hendrawan|Backhand Volley|-|AWAY->AWAY|S3|G1
#175|02:22:26|UE|Made Eskar Bholenath Revilla|Vibora|Out Back|AWAY->HOME|S3|G1
#174|02:21:45|WINNER|Made Eskar Bholenath Revilla|Backhand Volley|-|AWAY->AWAY|S3|G1
#173|02:21:13|WINNER|Made Eskar Bholenath Revilla|Smash for 4|-|AWAY->AWAY|S3|G1
#172|02:20:25|WINNER|Bagus Angga Boedy Pradewa|Smash for 4|-|HOME->HOME|S2|G12
#171|02:19:05|UE|Made Eskar Bholenath Revilla|Smash|Net|AWAY->HOME|S2|G12
#170|02:18:37|WINNER|Made Eskar Bholenath Revilla|Smash for 4|-|AWAY->AWAY|S2|G12
#169|02:17:53|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S2|G12
#168|02:17:36|UE|Bagus Angga Boedy Pradewa|Smash|Net|HOME->AWAY|S2|G12
#167|02:17:09|WINNER|Made Eskar Bholenath Revilla|Smash|-|AWAY->AWAY|S2|G12
#166|02:16:15|UE|Bagus Angga Boedy Pradewa|Lob|Out Back|HOME->AWAY|S2|G12
#165|02:15:39|UE|Irfandi Hendrawan|Backhand Volley|Out Left|AWAY->HOME|S2|G12
#163|02:14:56|WINNER|Bagus Angga Boedy Pradewa|Smash for 4|-|HOME->HOME|S2|G12
#162|02:14:19|UE|Made Eskar Bholenath Revilla|Bajada|Out Back|AWAY->HOME|S2|G12
#160|02:13:41|WINNER|Irfandi Hendrawan|Vibora|-|AWAY->AWAY|S2|G12
#159|02:12:46|UE|Made Eskar Bholenath Revilla|Vibora|Net|AWAY->HOME|S2|G11
#158|02:10:36|UE|Made Eskar Bholenath Revilla|Backhand Volley|Out Left|AWAY->HOME|S2|G11
#157|02:09:28|WINNER|Irfandi Hendrawan|Forehand|-|AWAY->AWAY|S2|G11
#156|02:09:02|WINNER|Bagus Angga Boedy Pradewa|Backhand Volley|-|HOME->HOME|S2|G11
#155|02:08:39|UE|Tio Juliandi Hutauruk|Smash|Out Back|HOME->AWAY|S2|G11
#154|02:07:52|UE|Irfandi Hendrawan|Smash|Out Left|AWAY->HOME|S2|G11
#153|02:07:19|UE|Irfandi Hendrawan|Backhand Volley|Out Left|AWAY->HOME|S2|G11
#152|02:06:56|WINNER|Tio Juliandi Hutauruk|Lob|-|HOME->HOME|S2|G11
#151|02:05:51|WINNER|Made Eskar Bholenath Revilla|Smash for 4|-|AWAY->AWAY|S2|G11
#149|02:05:21|UE|Tio Juliandi Hutauruk|Forehand|Net|HOME->AWAY|S2|G11
#148|02:04:50|WINNER|Irfandi Hendrawan|Backhand Volley|-|AWAY->AWAY|S2|G11
#147|02:03:39|UE|Bagus Angga Boedy Pradewa|Forehand Volley|Net|HOME->AWAY|S2|G10
#146|02:03:02|WINNER|Irfandi Hendrawan|Backhand Volley|-|AWAY->AWAY|S2|G10
#145|02:02:12|WINNER|Tio Juliandi Hutauruk|Forehand Volley|-|HOME->HOME|S2|G10
#143|02:00:26|WINNER|Bagus Angga Boedy Pradewa|Smash for 3|-|HOME->HOME|S2|G10
#141|01:59:27|UE|Bagus Angga Boedy Pradewa|Gancho|Out Right|HOME->AWAY|S2|G10
#140|01:58:45|UE|Tio Juliandi Hutauruk|Forehand Volley|Out Back|HOME->AWAY|S2|G10
#139|01:58:09|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S2|G10
#138|01:57:38|WINNER|Made Eskar Bholenath Revilla|Vibora|-|AWAY->AWAY|S2|G10
#137|01:56:59|UE|Irfandi Hendrawan|Lob|Out Back|AWAY->HOME|S2|G10
#136|01:56:29|WINNER|Bagus Angga Boedy Pradewa|Counter Smash|-|HOME->HOME|S2|G10
#135|01:56:03|WINNER|Made Eskar Bholenath Revilla|Forehand Volley|-|AWAY->AWAY|S2|G10
#134|01:55:24|UE|Tio Juliandi Hutauruk|Service Return|Out Right|HOME->AWAY|S2|G9
#133|01:55:07|UE|Bagus Angga Boedy Pradewa|Service Return|Out Back|HOME->AWAY|S2|G9
#132|01:54:50|UE|Bagus Angga Boedy Pradewa|Backhand|Net|HOME->AWAY|S2|G9
#131|01:53:57|WINNER|Irfandi Hendrawan|Forehand Volley|-|AWAY->AWAY|S2|G9
#130|01:52:56|WINNER|Bagus Angga Boedy Pradewa|Backhand Volley|-|HOME->HOME|S2|G9
#129|01:52:33|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S2|G8
#128|01:52:08|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S2|G8
#127|01:51:22|WINNER|Made Eskar Bholenath Revilla|Backhand Volley|-|AWAY->AWAY|S2|G8
#126|01:51:04|UE|Bagus Angga Boedy Pradewa|Forehand Volley|Net|HOME->AWAY|S2|G8
#125|01:50:45|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S2|G8
#124|01:49:49|UE|Bagus Angga Boedy Pradewa|Smash|Out Back|HOME->AWAY|S2|G8
#123|01:49:15|UE|Irfandi Hendrawan|Service Return|Net|AWAY->HOME|S2|G8
#122|01:48:11|UE|Tio Juliandi Hutauruk|Forehand|Net|HOME->AWAY|S2|G8
#121|01:47:35|UE|Irfandi Hendrawan|Service Return|Net|AWAY->HOME|S2|G8
#119|01:46:35|UE|Tio Juliandi Hutauruk|Forehand Volley|Out Right|HOME->AWAY|S2|G8
#118|01:45:39|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S2|G8
#117|01:44:57|WINNER|Made Eskar Bholenath Revilla|Smash for 4|-|AWAY->AWAY|S2|G7
#116|01:44:11|UE|Bagus Angga Boedy Pradewa|Smash|Out Back|HOME->AWAY|S2|G7
#115|01:43:41|UE|Tio Juliandi Hutauruk|Forehand Volley|Net|HOME->AWAY|S2|G7
#114|01:43:25|UE|Tio Juliandi Hutauruk|Forehand|Out Back|HOME->AWAY|S2|G7
#113|01:42:36|UE|Made Eskar Bholenath Revilla|Backhand Volley|Net|AWAY->HOME|S2|G6
#112|01:42:05|UE|Irfandi Hendrawan|Lob|Out Back|AWAY->HOME|S2|G6
#111|01:41:16|UE|Bagus Angga Boedy Pradewa|Gancho|Out Left|HOME->AWAY|S2|G6
#110|01:40:08|UE|Made Eskar Bholenath Revilla|Service Return|Net|AWAY->HOME|S2|G6
#109|01:39:46|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S2|G6
#108|01:39:08|WINNER|Irfandi Hendrawan|Smash|-|AWAY->AWAY|S2|G5
#107|01:38:39|WINNER|Irfandi Hendrawan|Bajada|-|AWAY->AWAY|S2|G5
#106|01:38:11|UE|Bagus Angga Boedy Pradewa|Smash|Net|HOME->AWAY|S2|G5
#105|01:37:44|UE|Bagus Angga Boedy Pradewa|Lob|Out Back|HOME->AWAY|S2|G5
#104|01:37:23|UE|Made Eskar Bholenath Revilla|Smash|Net|AWAY->HOME|S2|G5
#103|01:36:45|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S2|G4
#102|01:35:52|WINNER|Irfandi Hendrawan|Smash|-|AWAY->AWAY|S2|G4
#101|01:35:30|UE|Irfandi Hendrawan|Service Return|Net|AWAY->HOME|S2|G4
#100|01:35:08|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S2|G4
#99|01:34:57|UE|Irfandi Hendrawan|Service Return|Net|AWAY->HOME|S2|G4
#98|01:33:14|UE|Made Eskar Bholenath Revilla|Bajada|Net|AWAY->HOME|S2|G3
#97|01:21:44|UE|Bagus Angga Boedy Pradewa|Forehand|Net|HOME->AWAY|S2|G3
#96|01:21:36|UE|Irfandi Hendrawan|Smash|Out Back|AWAY->HOME|S2|G3
#88|01:18:45|WINNER|Made Eskar Bholenath Revilla|Smash for 4|-|AWAY->AWAY|S2|G3
#87|01:18:19|WINNER|Tio Juliandi Hutauruk|Smash|-|HOME->HOME|S2|G3
#86|01:17:40|WINNER|Bagus Angga Boedy Pradewa|Bajada|-|HOME->HOME|S2|G3
#85|01:17:14|WINNER|Irfandi Hendrawan|Backhand Volley|-|AWAY->AWAY|S2|G3
#84|01:16:59|WINNER|Irfandi Hendrawan|Bajada|-|AWAY->AWAY|S2|G3
#83|01:16:42|WINNER|Irfandi Hendrawan|Forehand Volley|-|AWAY->AWAY|S2|G3
#82|01:16:11|UE|Made Eskar Bholenath Revilla|Bajada|Net|AWAY->HOME|S2|G3
#81|01:15:47|WINNER|Bagus Angga Boedy Pradewa|Smash for 4|-|HOME->HOME|S2|G3
#79|01:14:42|WINNER|Bagus Angga Boedy Pradewa|Forehand Volley|-|HOME->HOME|S2|G2
#78|01:14:28|UE|Made Eskar Bholenath Revilla|Smash|Out Back|AWAY->HOME|S2|G2
#77|01:14:06|WINNER|Irfandi Hendrawan|Forehand|-|AWAY->AWAY|S2|G2
#76|01:13:39|WINNER|Made Eskar Bholenath Revilla|Smash|-|AWAY->AWAY|S2|G2
#74|01:13:03|WINNER|Tio Juliandi Hutauruk|Bandeja|-|HOME->HOME|S2|G2
#73|01:12:48|WINNER|Bagus Angga Boedy Pradewa|Forehand Volley|-|HOME->HOME|S2|G2
#72|01:11:41|WINNER|Made Eskar Bholenath Revilla|Smash|-|AWAY->AWAY|S2|G1
#71|01:11:20|WINNER|Irfandi Hendrawan|Smash|-|AWAY->AWAY|S2|G1
#70|01:10:57|UE|Tio Juliandi Hutauruk|Bajada|Out Back|HOME->AWAY|S2|G1
#69|01:09:38|UE|Tio Juliandi Hutauruk|Service Return|Net|HOME->AWAY|S2|G1
#68|22:59:07|WINNER|Made Eskar Bholenath Revilla|Smash|-|AWAY->AWAY|S1|G12
#67|22:58:32|WINNER|Irfandi Hendrawan|Forehand Volley|-|AWAY->AWAY|S1|G12
#66|22:58:16|UE|Bagus Angga Boedy Pradewa|Forehand Volley|Net|HOME->AWAY|S1|G12
#65|22:57:56|UE|Bagus Angga Boedy Pradewa|Forehand Volley|Net|HOME->AWAY|S1|G12
#64|22:57:31|WINNER|Bagus Angga Boedy Pradewa|Smash for 4|-|HOME->HOME|S1|G12
#63|22:56:25|WINNER|Irfandi Hendrawan|Rulo|-|AWAY->AWAY|S1|G11
#62|22:56:02|WINNER|Made Eskar Bholenath Revilla|Forehand Volley|-|AWAY->AWAY|S1|G11
#61|22:55:32|UE|Bagus Angga Boedy Pradewa|Service Return|Out Left|HOME->AWAY|S1|G11
#60|22:55:06|WINNER|Made Eskar Bholenath Revilla|Bandeja|-|AWAY->AWAY|S1|G11
#59|22:54:38|UE|Tio Juliandi Hutauruk|Lob|Out Right|HOME->AWAY|S1|G10
#58|22:53:38|WINNER|Made Eskar Bholenath Revilla|Counter Smash|-|AWAY->AWAY|S1|G10
#57|22:53:05|WINNER|Irfandi Hendrawan|Counter Smash|-|AWAY->AWAY|S1|G10
#56|22:52:49|WINNER|Tio Juliandi Hutauruk|Bandeja|-|HOME->HOME|S1|G10
#55|22:52:28|WINNER|Tio Juliandi Hutauruk|Forehand Volley|-|HOME->HOME|S1|G10
#54|22:52:06|UE|Tio Juliandi Hutauruk|Forehand|Net|HOME->AWAY|S1|G10
#53|22:51:13|UE|Tio Juliandi Hutauruk|Backhand Volley|Out Back|HOME->AWAY|S1|G10
#52|22:50:36|WINNER|Tio Juliandi Hutauruk|Forehand Volley|-|HOME->HOME|S1|G10
#51|22:49:19|WINNER|Made Eskar Bholenath Revilla|Forehand Volley|-|AWAY->AWAY|S1|G9
#50|22:48:22|WINNER|Bagus Angga Boedy Pradewa|Smash for 3|-|HOME->HOME|S1|G9
#49|22:47:39|WINNER|Made Eskar Bholenath Revilla|Smash for 3|-|AWAY->AWAY|S1|G9
#48|22:47:02|UE|Bagus Angga Boedy Pradewa|Service Return|Net|HOME->AWAY|S1|G9
#47|22:46:50|WINNER|Made Eskar Bholenath Revilla|Forehand Volley|-|AWAY->AWAY|S1|G9
#46|22:43:52|UE|Made Eskar Bholenath Revilla|Backhand|Net|AWAY->HOME|S1|G8
#45|22:43:30|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S1|G8
#44|22:42:44|WINNER|Bagus Angga Boedy Pradewa|Forehand Volley|-|HOME->HOME|S1|G8
#43|22:41:53|WINNER|Bagus Angga Boedy Pradewa|Forehand|-|HOME->HOME|S1|G8
#42|22:41:41|WINNER|Irfandi Hendrawan|Backhand|-|AWAY->AWAY|S1|G8
#41|22:40:32|WINNER|Irfandi Hendrawan|Smash for 3|-|AWAY->AWAY|S1|G7
#40|22:40:01|UE|Made Eskar Bholenath Revilla|Bandeja|Out Back|AWAY->HOME|S1|G7
#39|22:39:38|WINNER|Made Eskar Bholenath Revilla|Smash for 3|-|AWAY->AWAY|S1|G7
#38|22:39:14|UE|Tio Juliandi Hutauruk|Backhand|Net|HOME->AWAY|S1|G7
#37|22:38:51|WINNER|Made Eskar Bholenath Revilla|Smash|-|AWAY->AWAY|S1|G7
#36|22:38:04|UE|Irfandi Hendrawan|Backhand Volley|Net|AWAY->HOME|S1|G7
#35|22:37:35|WINNER|Bagus Angga Boedy Pradewa|Smash for 4|-|HOME->HOME|S1|G6
#34|22:37:06|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S1|G6
#33|22:36:50|WINNER|Tio Juliandi Hutauruk|Forehand Volley|-|HOME->HOME|S1|G6
#32|22:36:27|UE|Tio Juliandi Hutauruk|Backhand Volley|Net|HOME->AWAY|S1|G6
#31|22:36:11|UE|Irfandi Hendrawan|Forehand|Net|AWAY->HOME|S1|G6
#30|22:33:53|UE|Made Eskar Bholenath Revilla|Backhand|Out Back|AWAY->HOME|S1|G5
#29|22:32:57|UE|Made Eskar Bholenath Revilla|Smash|Out Back|AWAY->HOME|S1|G5
#28|22:32:14|UE|Irfandi Hendrawan|Smash|Out Back|AWAY->HOME|S1|G5
#27|22:31:54|UE|Bagus Angga Boedy Pradewa|Forehand|Net|HOME->AWAY|S1|G5
#26|22:31:14|WINNER|Irfandi Hendrawan|Bandeja|-|AWAY->AWAY|S1|G5
#25|22:31:00|UE|Irfandi Hendrawan|Forehand|Out Right|AWAY->HOME|S1|G5
#24|22:30:14|UE|Made Eskar Bholenath Revilla|Counter Smash|Out Right|AWAY->HOME|S1|G4
#23|22:29:37|UE|Irfandi Hendrawan|Bajada|Net|AWAY->HOME|S1|G4
#22|22:28:33|WINNER|Bagus Angga Boedy Pradewa|Smash for 3|-|HOME->HOME|S1|G4
#21|22:27:56|WINNER|Irfandi Hendrawan|Backhand Volley|-|AWAY->AWAY|S1|G4
#20|22:27:16|UE|Made Eskar Bholenath Revilla|Bajada|Net|AWAY->HOME|S1|G4
#19|22:26:04|WINNER|Irfandi Hendrawan|Smash|-|AWAY->AWAY|S1|G3
#18|22:25:41|UE|Bagus Angga Boedy Pradewa|Service Return|Net|HOME->AWAY|S1|G3
#17|22:25:27|UE|Bagus Angga Boedy Pradewa|Bajada|Net|HOME->AWAY|S1|G3
#16|22:25:01|UE|Irfandi Hendrawan|Forehand Volley|Net|AWAY->HOME|S1|G3
#15|22:24:36|WINNER|Irfandi Hendrawan|Bandeja|-|AWAY->AWAY|S1|G3
#14|22:24:02|WINNER|Bagus Angga Boedy Pradewa|Forehand Volley|-|HOME->HOME|S1|G2
#13|22:23:36|UE|Irfandi Hendrawan|Service Return|Out Back|AWAY->HOME|S1|G2
#12|22:22:51|UE|Bagus Angga Boedy Pradewa|Forehand Volley|Net|HOME->AWAY|S1|G2
#11|22:22:10|WINNER|Made Eskar Bholenath Revilla|Smash for 3|-|AWAY->AWAY|S1|G2
#10|22:21:47|WINNER|Tio Juliandi Hutauruk|Bandeja|-|HOME->HOME|S1|G2
#9|22:21:03|UE|Made Eskar Bholenath Revilla|Lob|Out Right|AWAY->HOME|S1|G2
#8|22:19:49|UE|Tio Juliandi Hutauruk|Lob|Out Back|HOME->AWAY|S1|G1
#7|22:19:27|UE|Made Eskar Bholenath Revilla|Forehand Volley|Net|AWAY->HOME|S1|G1
#6|22:19:05|WINNER|Bagus Angga Boedy Pradewa|Smash|-|HOME->HOME|S1|G1
#5|22:18:33|UE|Tio Juliandi Hutauruk|Forehand Volley|Net|HOME->AWAY|S1|G1
#4|22:18:13|UE|Bagus Angga Boedy Pradewa|Service Return|Out Back|HOME->AWAY|S1|G1
#3|22:17:53|UE|Tio Juliandi Hutauruk|Service Return|Net|HOME->AWAY|S1|G1
`.trim();

function clockToRelativeSeconds(ts: string, startEpochSec: number): number {
  const [hh, mm, ss] = ts.split(':').map((n) => parseInt(n, 10));
  let sec = hh * 3600 + mm * 60 + ss;
  // Match started at 22:17:53 and crossed midnight into 01:09:38..02:37:43
  if (hh < 12) sec += 24 * 3600;
  return Math.max(0, sec - startEpochSec);
}

function buildVerbatimPadlStatsMatch(): MatchRecord {
  const players: Record<CourtSlot, MatchSlotPlayer> = {
    HOME_LEFT: {
      id: 'p-bagus',
      name: 'Bagus Angga Boedy Pradewa',
      shortName: 'Bagus Angga',
      slot: 'HOME_LEFT',
      side: 'HOME',
      courtSideLabel: 'HOME LEFT',
      color: '#EA580C',
    },
    HOME_RIGHT: {
      id: 'p-tio',
      name: 'Tio Juliandi Hutauruk',
      shortName: 'Tio Juliandi',
      slot: 'HOME_RIGHT',
      side: 'HOME',
      courtSideLabel: 'HOME RIGHT',
      color: '#7C3AED',
    },
    AWAY_LEFT: {
      id: 'p-made',
      name: 'Made Eskar Bholenath Revilla',
      shortName: 'Made Eskar',
      slot: 'AWAY_LEFT',
      side: 'AWAY',
      courtSideLabel: 'AWAY LEFT',
      color: '#2563EB',
    },
    AWAY_RIGHT: {
      id: 'p-irfandi',
      name: 'Irfandi Hendrawan',
      shortName: 'Irfandi Hendrawan',
      slot: 'AWAY_RIGHT',
      side: 'AWAY',
      courtSideLabel: 'AWAY RIGHT',
      color: '#059669',
    },
  };

  const slotByName: Record<string, CourtSlot> = {
    'Bagus Angga Boedy Pradewa': 'HOME_LEFT',
    'Tio Juliandi Hutauruk': 'HOME_RIGHT',
    'Made Eskar Bholenath Revilla': 'AWAY_LEFT',
    'Irfandi Hendrawan': 'AWAY_RIGHT',
  };

  const chronologicalLines = VERBATIM_PADLSTATS_189_RAW.split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .reverse();

  // First point timestamp is 22:17:53
  const firstPointClockSec = 22 * 3600 + 17 * 60 + 53;

  // Group lines by Set-Game to know exact game boundaries & game winners without guessing
  interface ParsedRawLine {
    displayNumber: number;
    timestamp: string;
    outcome: 'WINNER' | 'UNFORCED_ERROR';
    actingSlot: CourtSlot;
    actingSide: TeamSide;
    pointWinnerSide: TeamSide;
    shotType: ShotType;
    errorDirection?: ErrorDirection;
    setNumber: 1 | 2 | 3;
    gameNumber: number;
  }

  const parsedRows: ParsedRawLine[] = chronologicalLines.map((line) => {
    const [numStr, timestamp, outRaw, playerName, shotRaw, errRaw, sidesRaw, setRaw, gameRaw] =
      line.split('|');
    const [actingSideStr, winnerSideStr] = sidesRaw.split('->');
    const actingSlot = slotByName[playerName];
    return {
      displayNumber: parseInt(numStr.replace('#', ''), 10),
      timestamp,
      outcome: outRaw === 'WINNER' ? 'WINNER' : 'UNFORCED_ERROR',
      actingSlot,
      actingSide: actingSideStr as TeamSide,
      pointWinnerSide: winnerSideStr as TeamSide,
      shotType: shotRaw as ShotType,
      errorDirection: errRaw === '-' ? undefined : (errRaw as ErrorDirection),
      setNumber: parseInt(setRaw.replace('S', ''), 10) as 1 | 2 | 3,
      gameNumber: parseInt(gameRaw.replace('G', ''), 10),
    };
  });

  // Determine exact servingSide for each game directly from Service Return events & standard alternation
  // Verified from verbatim Service Return shots:
  // Set 1: G1=AWAY, G2=HOME, G3=AWAY, ... (odd=AWAY, even=HOME)
  // Set 2: G1=AWAY, G2=HOME, G3=AWAY, G4=HOME, ... (odd=AWAY, even=HOME)
  // Set 3: G1=AWAY, G2=HOME, G3=AWAY, G4=HOME, G5=AWAY, G6=HOME
  const getServingSideForGame = (_setNum: number, gameNum: number): TeamSide =>
    gameNum % 2 === 1 ? 'AWAY' : 'HOME';

  const points: MatchPointEvent[] = [];

  let currentSetTrack = 1;
  let homeGamesInSet = 0;
  let awayGamesInSet = 0;

  let idx = 0;
  while (idx < parsedRows.length) {
    const gSet = parsedRows[idx].setNumber;
    const gNum = parsedRows[idx].gameNumber;
    if (gSet !== currentSetTrack) {
      currentSetTrack = gSet;
      homeGamesInSet = 0;
      awayGamesInSet = 0;
    }

    const gameSlice: ParsedRawLine[] = [];
    while (
      idx < parsedRows.length &&
      parsedRows[idx].setNumber === gSet &&
      parsedRows[idx].gameNumber === gNum
    ) {
      gameSlice.push(parsedRows[idx]);
      idx++;
    }

    const servingSide = getServingSideForGame(gSet, gNum);
    const receiverSide: TeamSide = servingSide === 'HOME' ? 'AWAY' : 'HOME';

    let hPts = 0;
    let aPts = 0;

    gameSlice.forEach((row, pInGame) => {
      const isLastInGame = pInGame === gameSlice.length - 1;

      // FIP Star Point rule used in IPL 2026:
      // 1st Deuce (3-3) & 2nd Deuce (4-4) play Advantage; 3rd Deuce (5-5) is Star Point sudden death.
      const receiverPts = receiverSide === 'HOME' ? hPts : aPts;
      const serverPts = servingSide === 'HOME' ? hPts : aPts;
      const isStarPoint = hPts >= 5 && aPts >= 5 && hPts === aPts;
      const isNaturalAdvBp = receiverPts >= 3 && receiverPts > serverPts;
      const isBreakPoint = isNaturalAdvBp || isStarPoint;

      const pointIndex = points.length + 1;

      points.push({
        id: `ab139ee9-pt-${row.displayNumber}`,
        pointIndex,
        displayNumber: row.displayNumber,
        timestamp: row.timestamp,
        videoSeconds: clockToRelativeSeconds(row.timestamp, firstPointClockSec),
        setNumber: row.setNumber,
        gameNumber: row.gameNumber,
        homeGamesBefore: homeGamesInSet,
        awayGamesBefore: awayGamesInSet,
        servingSide,
        isBreakPoint,
        isGameWinningPoint: isLastInGame,
        isGoldenPoint: isStarPoint ? true : undefined,
        actingSlot: row.actingSlot,
        actingSide: row.actingSide,
        outcome: row.outcome,
        pointWinnerSide: row.pointWinnerSide,
        shotType: row.shotType,
        errorDirection: row.errorDirection,
      });

      if (row.pointWinnerSide === 'HOME') hPts++;
      else aPts++;
    });

    const lastPtWinner = gameSlice[gameSlice.length - 1].pointWinnerSide;
    if (lastPtWinner === 'HOME') homeGamesInSet++;
    else awayGamesInSet++;
  }

  return {
    id: 'ab139ee9-da71-436d-8597-8f6bb97b278b',
    competition: 'Indonesian Padel League 2026',
    round: 'Round 1',
    fixture: 'Fixture 43',
    matchLabel: 'Match 4',
    category: "Men's Local",
    venue: 'Padelio Social Hub, Jakarta',
    session: 'Session 3',
    officialScorer: 'Padlstats Official',
    status: 'FINISHED',
    scoringRule: 'STAR_POINT',
    homeTeamId: 'belio',
    awayTeamId: 'yasika',
    homeTeamName: 'BELIO MIDNIGHT BORNEO',
    awayTeamName: 'YASIKA PADEL CLUB',
    players,
    sets: [
      { setNumber: 1, homeGames: 5, awayGames: 7 },
      { setNumber: 2, homeGames: 7, awayGames: 5 },
      { setNumber: 3, homeGames: 1, awayGames: 5 },
    ],
    currentPointScore: { home: '0', away: '0' },
    currentServerSlot: 'AWAY_RIGHT',
    points,
  };
}

/**
 * ONLY real PadlStats matches — zero simulated/fabricated point-by-point matches!
 */
export const INITIAL_IPL_MATCHES: MatchRecord[] = [buildVerbatimPadlStatsMatch()];

/**
 * Zero fabricated coach bookmarks — starts completely clean!
 */
export const INITIAL_COACH_BOOKMARKS: CoachStudyBookmark[] = [];
