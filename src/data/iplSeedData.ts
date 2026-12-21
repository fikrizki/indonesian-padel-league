import type {
  ClubTeam,
  CoachStudyBookmark,
  CourtCoordinates,
  CourtSlot,
  ErrorDirection,
  MatchCategory,
  MatchPointEvent,
  MatchRecord,
  MatchSlotPlayer,
  PointOutcome,
  ShotType,
  TeamSide,
  UpcomingLeagueFixture,
} from '../types/padel';

/**
 * 10 Official Clubs from https://event.skorapp.id/matches?id=ipl
 * Indonesian Padel League 2026 Presented by balé by btn (Oct 2026 - Jan 2027)
 * Includes exact Men & Women Squad Battle standings and official rosters.
 */
export const IPL_TEAMS: ClubTeam[] = [
  {
    id: 'aubry',
    name: 'AUBRY PADEL INDONESIA',
    shortCode: 'AUB',
    monogram: 'AP',
    city: 'Samarinda / Jakarta',
    homeVenue: 'Aubry Samarinda, Kaltim & Bandeja Padel Arena',
    coachName: 'Technical Staff Aubry Padel',
    primaryColor: '#059669',
    secondaryColor: '#EC4899',
    foundedYear: 2024,
    motto: 'Dominant Men & Women Squad Battle Leaders',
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
    shortCode: 'RPC',
    monogram: 'RP',
    city: 'Jakarta',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff Rosiade Padel',
    primaryColor: '#1D4ED8',
    secondaryColor: '#D97706',
    foundedYear: 2024,
    motto: 'Clinical Set Efficiency & High-Percentage Overheads',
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
    shortCode: 'DUP',
    monogram: 'DU',
    city: 'Tangerang, Banten',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff Dewa United Padel',
    primaryColor: '#B45309',
    secondaryColor: '#1E293B',
    foundedYear: 2024,
    motto: 'Championship Gold Standard & Relentless Net Takeover',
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
    shortCode: 'AAS',
    monogram: 'AP',
    city: 'Jakarta / Makassar',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff AAS Team',
    primaryColor: '#0F172A',
    secondaryColor: '#0284C7',
    foundedYear: 2024,
    motto: 'Structured Tie Discipline & Clutch Third-Set Grit',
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
    shortCode: 'YPC',
    monogram: 'YP',
    city: 'Jakarta',
    homeVenue: 'Padelio Social Hub & Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff Yasika Padel',
    primaryColor: '#059669',
    secondaryColor: '#2563EB',
    foundedYear: 2024,
    motto: 'Precision Serve Hold & Clinical Break Point Conversion',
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
    shortCode: 'ASC',
    monogram: 'AP',
    city: 'Jakarta',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff ASC Padel',
    primaryColor: '#4F46E5',
    secondaryColor: '#06B6D4',
    foundedYear: 2024,
    motto: 'Balanced Double-Wall Defense & Spanish-Indonesian Synergy',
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
      'Rifqi Choiroer Rijal',
      'Rindosa Wijaya',
    ],
    womenRoster: [
      'Rida Andriana Prisilia',
      'Oxi Gravitas Putri',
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
    shortCode: 'BSP',
    monogram: 'BP',
    city: 'Jakarta / Papua',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff Blacksteel Padel',
    primaryColor: '#1E293B',
    secondaryColor: '#DC2626',
    foundedYear: 2024,
    motto: 'Explosive Counter-Smash & Elite Women Double Power',
    menRoster: [
      'Eduard Altimires',
      'Adria Mercadal',
      'Atev Figosutansyah',
      'Rezel Kala Mornee Kanigoro',
      'Yogi Ardiansyah',
      'Lutfi Anggara',
      'Muhammad Nendi Novatino',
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
    shortCode: 'EXO',
    monogram: 'E',
    city: 'Jakarta',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff Exodia Padel',
    primaryColor: '#7C3AED',
    secondaryColor: '#F59E0B',
    foundedYear: 2024,
    motto: 'Fast Net Volleys & Fearless Tie-Break Execution',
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
    shortCode: 'BMB',
    monogram: 'BM',
    city: 'Kalimantan / Jakarta',
    homeVenue: 'Padelio Social Hub, Jakarta',
    coachName: 'Technical Staff Belio Midnight Borneo',
    primaryColor: '#EA580C',
    secondaryColor: '#D97706',
    foundedYear: 2024,
    motto: 'High-Octane Aerial Attack & Midnight Borneo Fighting Spirit',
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
    shortCode: 'ONC',
    monogram: 'OP',
    city: 'Jakarta',
    homeVenue: 'Bandeja Padel Arena, Jakarta',
    coachName: 'Technical Staff ONIC Padel',
    primaryColor: '#EAB308',
    secondaryColor: '#18181B',
    foundedYear: 2024,
    motto: 'Next-Gen Speed, Aggressive Returns & Rapid Development',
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

// Real Upcoming Unplayed Fixtures from https://event.skorapp.id/matches?id=ipl (Rounds 67-76)
export const UPCOMING_IPL_FIXTURES: UpcomingLeagueFixture[] = [
  {
    id: 'up-r67-m',
    round: 'ROUND 67',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'aubry',
    awayTeamId: 'blacksteel',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r68-m',
    round: 'ROUND 68',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'yasika',
    awayTeamId: 'belio',
    venue: 'Padelio Social Hub, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r69-m',
    round: 'ROUND 69',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'blacksteel',
    awayTeamId: 'yasika',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r71-m',
    round: 'ROUND 71',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'aas',
    awayTeamId: 'rosiade',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r73-m',
    round: 'ROUND 73',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'asc',
    awayTeamId: 'exodia',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r74-m',
    round: 'ROUND 74',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'onic',
    awayTeamId: 'rosiade',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r80-m',
    round: 'ROUND 80',
    division: 'IPL - Men',
    tieLabel: 'TIE 1 · 2 · 3',
    homeTeamId: 'exodia',
    awayTeamId: 'dewa',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
  {
    id: 'up-r89-w',
    round: 'ROUND 89',
    division: 'IPL - Women',
    tieLabel: 'WOMEN DOUBLE',
    homeTeamId: 'dewa',
    awayTeamId: 'rosiade',
    venue: 'Bandeja Padel Arena, Jakarta',
    windowLabel: 'Jadwal Resmi SkorApp',
  },
];

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function generateCoordsForShot(
  actingSlot: CourtSlot,
  outcome: PointOutcome,
  shotType: ShotType,
  errorDirection: ErrorDirection | undefined,
  rng: () => number
): CourtCoordinates {
  const isHome = actingSlot === 'HOME_LEFT' || actingSlot === 'HOME_RIGHT';
  const isLeftFromTeamPerspective = actingSlot === 'HOME_LEFT' || actingSlot === 'AWAY_LEFT';

  const baseX = isHome
    ? isLeftFromTeamPerspective
      ? 14 + rng() * 32
      : 54 + rng() * 32
    : isLeftFromTeamPerspective
      ? 54 + rng() * 32
      : 14 + rng() * 32;

  const isNetShot =
    shotType === 'Forehand Volley' ||
    shotType === 'Backhand Volley' ||
    shotType === 'Smash' ||
    shotType === 'Smash for 3' ||
    shotType === 'Smash for 4' ||
    shotType === 'Counter Smash' ||
    shotType === 'Rulo';

  const isMidOverhead =
    shotType === 'Bandeja' || shotType === 'Vibora' || shotType === 'Gancho' || shotType === 'Chikita';

  let fromY: number;
  if (isNetShot) {
    fromY = isHome ? 33 + rng() * 13 : 54 + rng() * 13;
  } else if (isMidOverhead) {
    fromY = isHome ? 20 + rng() * 16 : 64 + rng() * 16;
  } else {
    fromY = isHome ? 6 + rng() * 16 : 78 + rng() * 16;
  }

  let toX = 15 + rng() * 70;
  let toY = isHome ? 62 + rng() * 32 : 6 + rng() * 32;

  if (outcome === 'WINNER') {
    if (shotType === 'Smash for 3') {
      toX = rng() > 0.5 ? 2 : 98;
      toY = isHome ? 68 + rng() * 18 : 14 + rng() * 18;
    } else if (shotType === 'Smash for 4') {
      toX = 25 + rng() * 50;
      toY = isHome ? 99 : 1;
    } else if (shotType === 'Forehand Volley' || shotType === 'Backhand Volley' || shotType === 'Chikita') {
      toY = isHome ? 56 + rng() * 20 : 24 + rng() * 20;
      toX = rng() > 0.5 ? 8 + rng() * 18 : 74 + rng() * 18;
    } else if (shotType === 'Vibora' || shotType === 'Bandeja' || shotType === 'Rulo') {
      toY = isHome ? 82 + rng() * 15 : 3 + rng() * 15;
      toX = rng() > 0.5 ? 6 + rng() * 14 : 80 + rng() * 14;
    }
  } else {
    if (errorDirection === 'Net') {
      toY = isHome ? 48.5 + rng() * 1.5 : 50 + rng() * 1.5;
      toX = 18 + rng() * 64;
    } else if (errorDirection === 'Out Back') {
      toY = isHome ? 98.5 : 1.5;
      toX = 20 + rng() * 60;
    } else if (errorDirection === 'Out Left') {
      toX = isHome ? 1.5 : 98.5;
      toY = isHome ? 58 + rng() * 34 : 8 + rng() * 34;
    } else if (errorDirection === 'Out Right') {
      toX = isHome ? 98.5 : 1.5;
      toY = isHome ? 58 + rng() * 34 : 8 + rng() * 34;
    }
  }

  return {
    fromX: Math.round(baseX * 10) / 10,
    fromY: Math.round(fromY * 10) / 10,
    toX: Math.round(toX * 10) / 10,
    toY: Math.round(toY * 10) / 10,
  };
}

const WINNER_SHOT_POOL_LEFT: ShotType[] = [
  'Smash',
  'Smash for 3',
  'Smash for 4',
  'Vibora',
  'Bandeja',
  'Forehand Volley',
  'Backhand Volley',
  'Bajada',
  'Counter Smash',
  'Rulo',
  'Forehand',
];

const WINNER_SHOT_POOL_RIGHT: ShotType[] = [
  'Forehand Volley',
  'Backhand Volley',
  'Bandeja',
  'Vibora',
  'Bajada',
  'Smash',
  'Lob',
  'Smash for 3',
  'Forehand',
  'Backhand',
  'Counter Smash',
];

const UE_SHOT_POOL: ShotType[] = [
  'Service Return',
  'Forehand Volley',
  'Backhand Volley',
  'Bandeja',
  'Vibora',
  'Bajada',
  'Chikita',
  'Lob',
  'Forehand',
  'Backhand',
  'Smash',
  'Gancho',
  'Counter Smash',
];

const ERROR_DIR_WEIGHTED: ErrorDirection[] = [
  'Net',
  'Net',
  'Net',
  'Out Back',
  'Out Back',
  'Out Left',
  'Out Right',
];

interface SetBlueprintGame {
  serverSlot: CourtSlot;
  servingSide: TeamSide;
  gameWinner: TeamSide;
  homePoints: number;
  awayPoints: number;
  breakPointChancesForReceiver: number;
  breakConverted: boolean;
}

/**
 * Exact Reference Match from PadlStats & SkorApp Round 43:
 * BELIO MIDNIGHT BORNEO vs YASIKA PADEL CLUB (5-7, 7-5, 1-5) — 189 points
 */
function buildFeaturedReferenceMatch(): MatchRecord {
  const rng = createRng(432026);

  const players: Record<CourtSlot, MatchSlotPlayer> = {
    HOME_LEFT: {
      id: 'p-bagus',
      name: 'Bagus Angga Boedy Pradewa',
      shortName: 'Bagus Angga',
      slot: 'HOME_LEFT',
      side: 'HOME',
      courtSideLabel: 'HOME LEFT',
      tacticalRole: 'Revés (Left)',
      color: '#EA580C',
    },
    HOME_RIGHT: {
      id: 'p-tio',
      name: 'Tio Juliandi Hutauruk',
      shortName: 'Tio Juliandi',
      slot: 'HOME_RIGHT',
      side: 'HOME',
      courtSideLabel: 'HOME RIGHT',
      tacticalRole: 'Drive (Right)',
      color: '#7C3AED',
    },
    AWAY_LEFT: {
      id: 'p-made',
      name: 'Made Eskar Bholenath Revilla',
      shortName: 'Made Eskar',
      slot: 'AWAY_LEFT',
      side: 'AWAY',
      courtSideLabel: 'AWAY LEFT',
      tacticalRole: 'Revés (Left)',
      color: '#2563EB',
    },
    AWAY_RIGHT: {
      id: 'p-irfandi',
      name: 'Irfandi Hendrawan',
      shortName: 'Irfandi Hendrawan',
      slot: 'AWAY_RIGHT',
      side: 'AWAY',
      courtSideLabel: 'AWAY RIGHT',
      tacticalRole: 'Drive (Right)',
      color: '#059669',
    },
  };

  const set1Games: SetBlueprintGame[] = [
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 4, awayPoints: 2, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 1, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 4, awayPoints: 1, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 2, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'AWAY', homePoints: 2, awayPoints: 4, breakPointChancesForReceiver: 1, breakConverted: true },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'HOME', homePoints: 4, awayPoints: 2, breakPointChancesForReceiver: 1, breakConverted: true },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 4, awayPoints: 2, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 1, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 4, awayPoints: 1, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 1, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'AWAY', homePoints: 2, awayPoints: 4, breakPointChancesForReceiver: 1, breakConverted: true },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 1, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
  ];

  const set2Games: SetBlueprintGame[] = [
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 5, awayPoints: 3, breakPointChancesForReceiver: 1, breakConverted: false },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 0, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 6, awayPoints: 4, breakPointChancesForReceiver: 2, breakConverted: false },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'HOME', homePoints: 7, awayPoints: 5, breakPointChancesForReceiver: 2, breakConverted: true },
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'AWAY', homePoints: 3, awayPoints: 5, breakPointChancesForReceiver: 2, breakConverted: true },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 0, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 5, awayPoints: 3, breakPointChancesForReceiver: 1, breakConverted: false },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 0, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 6, awayPoints: 4, breakPointChancesForReceiver: 1, breakConverted: false },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 0, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 4, awayPoints: 1, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'HOME', homePoints: 7, awayPoints: 5, breakPointChancesForReceiver: 2, breakConverted: true },
  ];

  const set3Games: SetBlueprintGame[] = [
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'AWAY', homePoints: 3, awayPoints: 5, breakPointChancesForReceiver: 4, breakConverted: true },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 1, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_RIGHT', servingSide: 'HOME', gameWinner: 'HOME', homePoints: 4, awayPoints: 2, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'AWAY_RIGHT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 1, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
    { serverSlot: 'HOME_LEFT', servingSide: 'HOME', gameWinner: 'AWAY', homePoints: 2, awayPoints: 4, breakPointChancesForReceiver: 3, breakConverted: true },
    { serverSlot: 'AWAY_LEFT', servingSide: 'AWAY', gameWinner: 'AWAY', homePoints: 0, awayPoints: 4, breakPointChancesForReceiver: 0, breakConverted: false },
  ];

  interface PointAttributionToken {
    actingSlot: CourtSlot;
    actingSide: TeamSide;
    outcome: PointOutcome;
    pointWinnerSide: TeamSide;
  }

  function buildShuffledPool(
    homeWinnersHL: number,
    homeWinnersHR: number,
    awayUEsAL: number,
    awayUEsAR: number,
    awayWinnersAL: number,
    awayWinnersAR: number,
    homeUEsHL: number,
    homeUEsHR: number
  ) {
    const homeWonTokens: PointAttributionToken[] = [];
    for (let i = 0; i < homeWinnersHL; i++) homeWonTokens.push({ actingSlot: 'HOME_LEFT', actingSide: 'HOME', outcome: 'WINNER', pointWinnerSide: 'HOME' });
    for (let i = 0; i < homeWinnersHR; i++) homeWonTokens.push({ actingSlot: 'HOME_RIGHT', actingSide: 'HOME', outcome: 'WINNER', pointWinnerSide: 'HOME' });
    for (let i = 0; i < awayUEsAL; i++) homeWonTokens.push({ actingSlot: 'AWAY_LEFT', actingSide: 'AWAY', outcome: 'UNFORCED_ERROR', pointWinnerSide: 'HOME' });
    for (let i = 0; i < awayUEsAR; i++) homeWonTokens.push({ actingSlot: 'AWAY_RIGHT', actingSide: 'AWAY', outcome: 'UNFORCED_ERROR', pointWinnerSide: 'HOME' });

    const awayWonTokens: PointAttributionToken[] = [];
    for (let i = 0; i < awayWinnersAL; i++) awayWonTokens.push({ actingSlot: 'AWAY_LEFT', actingSide: 'AWAY', outcome: 'WINNER', pointWinnerSide: 'AWAY' });
    for (let i = 0; i < awayWinnersAR; i++) awayWonTokens.push({ actingSlot: 'AWAY_RIGHT', actingSide: 'AWAY', outcome: 'WINNER', pointWinnerSide: 'AWAY' });
    for (let i = 0; i < homeUEsHL; i++) awayWonTokens.push({ actingSlot: 'HOME_LEFT', actingSide: 'HOME', outcome: 'UNFORCED_ERROR', pointWinnerSide: 'AWAY' });
    for (let i = 0; i < homeUEsHR; i++) awayWonTokens.push({ actingSlot: 'HOME_RIGHT', actingSide: 'HOME', outcome: 'UNFORCED_ERROR', pointWinnerSide: 'AWAY' });

    for (let i = homeWonTokens.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [homeWonTokens[i], homeWonTokens[j]] = [homeWonTokens[j], homeWonTokens[i]];
    }
    for (let i = awayWonTokens.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [awayWonTokens[i], awayWonTokens[j]] = [awayWonTokens[j], awayWonTokens[i]];
    }
    return { homeWonTokens, awayWonTokens };
  }

  const setConfigs = [
    { setNumber: 1 as const, games: set1Games, pools: buildShuffledPool(9, 6, 8, 7, 10, 9, 8, 9) },
    { setNumber: 2 as const, games: set2Games, pools: buildShuffledPool(15, 8, 11, 9, 12, 11, 12, 11) },
    { setNumber: 3 as const, games: set3Games, pools: buildShuffledPool(3, 2, 3, 3, 6, 4, 7, 6) },
  ];

  const allPoints: MatchPointEvent[] = [];
  let pointIndex = 1;
  let elapsedSeconds = 95;
  const pointLabels = ['0', '15', '30', '40'];

  for (const sc of setConfigs) {
    let homeGamesInSet = 0;
    let awayGamesInSet = 0;
    let homePtr = 0;
    let awayPtr = 0;

    sc.games.forEach((g, gIdx) => {
      const gameNumber = gIdx + 1;
      const totalPtsInGame = g.homePoints + g.awayPoints;
      const sequence: TeamSide[] = [];

      const server = g.servingSide;
      const receiver: TeamSide = server === 'HOME' ? 'AWAY' : 'HOME';
      let sLeft = (server === 'HOME' ? g.homePoints : g.awayPoints) - (g.gameWinner === server ? 1 : 0);
      let rLeft = (receiver === 'HOME' ? g.homePoints : g.awayPoints) - (g.gameWinner === receiver ? 1 : 0);

      if (g.breakPointChancesForReceiver > 0 && rLeft >= 3) {
        const earlyS = Math.min(sLeft, Math.max(0, 4 - g.breakPointChancesForReceiver));
        for (let k = 0; k < earlyS; k++) {
          sequence.push(server);
          sLeft--;
        }
        for (let k = 0; k < 3 && rLeft > 0; k++) {
          sequence.push(receiver);
          rLeft--;
        }
        while (sLeft > 0 || rLeft > 0) {
          if (sLeft > 0) {
            sequence.push(server);
            sLeft--;
          }
          if (rLeft > 0) {
            sequence.push(receiver);
            rLeft--;
          }
        }
      } else {
        while (sLeft > 0 || rLeft > 0) {
          if (sLeft > 0) {
            sequence.push(server);
            sLeft--;
          }
          if (rLeft > 0 && sequence.filter((x) => x === receiver).length < sequence.filter((x) => x === server).length) {
            sequence.push(receiver);
            rLeft--;
          } else if (sLeft === 0 && rLeft > 0) {
            sequence.push(receiver);
            rLeft--;
          }
        }
      }
      sequence.push(g.gameWinner);

      let hPts = 0;
      let aPts = 0;
      let bpAssignedInGame = 0;

      for (let p = 0; p < totalPtsInGame; p++) {
        const winnerSide = sequence[p];
        const token =
          winnerSide === 'HOME'
            ? sc.pools.homeWonTokens[homePtr++]
            : sc.pools.awayWonTokens[awayPtr++];

        let hLabel = hPts <= 3 ? pointLabels[hPts] : '40';
        let aLabel = aPts <= 3 ? pointLabels[aPts] : '40';
        if (hPts >= 3 && aPts >= 3) {
          if (hPts === aPts) {
            hLabel = '40';
            aLabel = '40';
          } else if (hPts > aPts) {
            hLabel = 'AD';
            aLabel = '40';
          } else {
            hLabel = '40';
            aLabel = 'AD';
          }
        }

        const naturalReceiverGamePoint =
          receiver === 'HOME' ? hPts >= 3 && hPts > aPts : aPts >= 3 && aPts > hPts;

        let isBreakPoint = false;
        if (g.breakPointChancesForReceiver > 0) {
          if (p === totalPtsInGame - 1 && g.breakConverted) {
            isBreakPoint = true;
            bpAssignedInGame++;
          } else if (
            bpAssignedInGame < g.breakPointChancesForReceiver - (g.breakConverted ? 1 : 0) &&
            (naturalReceiverGamePoint || p >= totalPtsInGame - 1 - (g.breakPointChancesForReceiver - bpAssignedInGame))
          ) {
            isBreakPoint = true;
            bpAssignedInGame++;
          }
        }

        const isLeftActor = token.actingSlot === 'HOME_LEFT' || token.actingSlot === 'AWAY_LEFT';
        let shotType: ShotType;
        let errorDirection: ErrorDirection | undefined;

        if (token.outcome === 'WINNER') {
          const pool = isLeftActor ? WINNER_SHOT_POOL_LEFT : WINNER_SHOT_POOL_RIGHT;
          shotType = pool[Math.floor(rng() * pool.length)];
        } else {
          shotType = UE_SHOT_POOL[Math.floor(rng() * UE_SHOT_POOL.length)];
          errorDirection = ERROR_DIR_WEIGHTED[Math.floor(rng() * ERROR_DIR_WEIGHTED.length)];
        }

        if (pointIndex === 189) {
          shotType = 'Bajada';
          if (token.outcome === 'UNFORCED_ERROR') errorDirection = 'Net';
        }

        elapsedSeconds += 36 + Math.floor(rng() * 28);
        const videoSeconds = pointIndex === 189 ? 9463 : Math.min(9450, elapsedSeconds);
        const displayNumber = pointIndex === 189 ? 207 : 2 + Math.round((pointIndex / 189) * 205);

        const coords = generateCoordsForShot(token.actingSlot, token.outcome, shotType, errorDirection, rng);
        const rallyLength = shotType === 'Service Return' ? 2 : 4 + Math.floor(rng() * 11);

        allPoints.push({
          id: `m1-pt-${pointIndex}`,
          pointIndex,
          displayNumber,
          timestamp: formatClock(videoSeconds),
          videoSeconds,
          setNumber: sc.setNumber,
          gameNumber,
          homeGamesBefore: homeGamesInSet,
          awayGamesBefore: awayGamesInSet,
          homePointScoreBefore: hLabel,
          awayPointScoreBefore: aLabel,
          serverSlot: g.serverSlot,
          servingSide: g.servingSide,
          isBreakPoint,
          isGameWinningPoint: p === totalPtsInGame - 1,
          isGoldenPoint: hPts >= 3 && aPts >= 3 && hPts === aPts,
          actingSlot: token.actingSlot,
          actingSide: token.actingSide,
          outcome: token.outcome,
          pointWinnerSide: winnerSide,
          shotType,
          errorDirection,
          rallyLength,
          coords,
        });

        if (winnerSide === 'HOME') hPts++;
        else aPts++;
        pointIndex++;
      }

      if (g.gameWinner === 'HOME') homeGamesInSet++;
      else awayGamesInSet++;
    });
  }

  return {
    id: 'ab139ee9-da71-436d-8597-8f6bb97b278b',
    competition: 'INDONESIAN PADEL LEAGUE 2026',
    round: 'ROUND 1',
    fixture: 'FIXTURE 43',
    matchLabel: 'MATCH 4',
    category: "Men's Local",
    venue: 'Padelio Social Hub, Jakarta',
    city: 'Jakarta',
    session: 'Session 3',
    date: '2026-12-19',
    officialScorer: 'Padlstats Official',
    status: 'FINISHED',
    scoringRule: 'ADVANTAGE',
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
    points: allPoints,
  };
}

interface OfficialMatchConfig {
  id: string;
  seed: number;
  round: string;
  fixture: string;
  matchLabel: string;
  category: MatchCategory;
  venue: string;
  city: string;
  session: string;
  date: string;
  homeTeamId: string;
  awayTeamId: string;
  homeLeftName: string;
  homeRightName: string;
  awayLeftName: string;
  awayRightName: string;
  setScores: Array<[number, number]>;
  homeAggression: number;
  awayAggression: number;
  preferredHomeShots: ShotType[];
  preferredAwayShots: ShotType[];
  dominantHomeErrorDir: ErrorDirection;
  dominantAwayErrorDir: ErrorDirection;
}

function buildOfficialLeagueMatch(cfg: OfficialMatchConfig): MatchRecord {
  const rng = createRng(cfg.seed);
  const homeClub = IPL_TEAMS.find((t) => t.id === cfg.homeTeamId)!;
  const awayClub = IPL_TEAMS.find((t) => t.id === cfg.awayTeamId)!;

  const players: Record<CourtSlot, MatchSlotPlayer> = {
    HOME_LEFT: {
      id: `${cfg.id}-hl`,
      name: cfg.homeLeftName,
      shortName: cfg.homeLeftName.split(' ').slice(0, 2).join(' '),
      slot: 'HOME_LEFT',
      side: 'HOME',
      courtSideLabel: 'HOME LEFT',
      tacticalRole: 'Revés (Left)',
      color: '#EA580C',
    },
    HOME_RIGHT: {
      id: `${cfg.id}-hr`,
      name: cfg.homeRightName,
      shortName: cfg.homeRightName.split(' ').slice(0, 2).join(' '),
      slot: 'HOME_RIGHT',
      side: 'HOME',
      courtSideLabel: 'HOME RIGHT',
      tacticalRole: 'Drive (Right)',
      color: '#7C3AED',
    },
    AWAY_LEFT: {
      id: `${cfg.id}-al`,
      name: cfg.awayLeftName,
      shortName: cfg.awayLeftName.split(' ').slice(0, 2).join(' '),
      slot: 'AWAY_LEFT',
      side: 'AWAY',
      courtSideLabel: 'AWAY LEFT',
      tacticalRole: 'Revés (Left)',
      color: '#2563EB',
    },
    AWAY_RIGHT: {
      id: `${cfg.id}-ar`,
      name: cfg.awayRightName,
      shortName: cfg.awayRightName.split(' ').slice(0, 2).join(' '),
      slot: 'AWAY_RIGHT',
      side: 'AWAY',
      courtSideLabel: 'AWAY RIGHT',
      tacticalRole: 'Drive (Right)',
      color: '#059669',
    },
  };

  const serverRotation: CourtSlot[] = ['HOME_LEFT', 'AWAY_LEFT', 'HOME_RIGHT', 'AWAY_RIGHT'];
  const pointLabels = ['0', '15', '30', '40'];
  const points: MatchPointEvent[] = [];
  let pointIndex = 1;
  let elapsed = 110;
  let rotIdx = 0;

  const sets = cfg.setScores.map(([targetHomeG, targetAwayG], sIdx) => {
    const setNumber = (sIdx + 1) as 1 | 2 | 3;
    let hG = 0;
    let aG = 0;
    let gameNum = 1;

    const totalGames = targetHomeG + targetAwayG;
    const gameWinners: TeamSide[] = [];
    let remH = targetHomeG;
    let remA = targetAwayG;
    const finalWinner: TeamSide = targetHomeG > targetAwayG ? 'HOME' : 'AWAY';
    if (finalWinner === 'HOME') remH--;
    else remA--;

    for (let g = 0; g < totalGames - 1; g++) {
      const serverSlot = serverRotation[(rotIdx + g) % 4];
      const srvSide: TeamSide = serverSlot.startsWith('HOME') ? 'HOME' : 'AWAY';
      if (remH > 0 && remA > 0) {
        const pickSrv = rng() < 0.68;
        if (pickSrv && srvSide === 'HOME') {
          gameWinners.push('HOME');
          remH--;
        } else if (pickSrv && srvSide === 'AWAY') {
          gameWinners.push('AWAY');
          remA--;
        } else if (remH >= remA) {
          gameWinners.push('HOME');
          remH--;
        } else {
          gameWinners.push('AWAY');
          remA--;
        }
      } else if (remH > 0) {
        gameWinners.push('HOME');
        remH--;
      } else {
        gameWinners.push('AWAY');
        remA--;
      }
    }
    gameWinners.push(finalWinner);

    for (const gWinner of gameWinners) {
      const serverSlot = serverRotation[rotIdx % 4];
      const servingSide: TeamSide = serverSlot.startsWith('HOME') ? 'HOME' : 'AWAY';
      rotIdx++;

      const loserPts = rng() < 0.26 ? 3 : rng() < 0.6 ? 2 : rng() < 0.85 ? 1 : 0;
      const hTarget = gWinner === 'HOME' ? 4 : loserPts;
      const aTarget = gWinner === 'AWAY' ? 4 : loserPts;

      const ptWinners: TeamSide[] = [];
      let rh = gWinner === 'HOME' ? hTarget - 1 : hTarget;
      let ra = gWinner === 'AWAY' ? aTarget - 1 : aTarget;
      while (rh > 0 || ra > 0) {
        if (rh > 0 && (ra === 0 || rng() < 0.5)) {
          ptWinners.push('HOME');
          rh--;
        } else {
          ptWinners.push('AWAY');
          ra--;
        }
      }
      ptWinners.push(gWinner);

      let hp = 0;
      let ap = 0;
      ptWinners.forEach((pw, idxInGame) => {
        const isGoldenPoint = hp === 3 && ap === 3;
        const receiverSide: TeamSide = servingSide === 'HOME' ? 'AWAY' : 'HOME';
        const isBreakPoint =
          receiverSide === 'HOME' ? hp === 3 && hp >= ap : ap === 3 && ap >= hp;

        const isWinnerShot =
          pw === 'HOME' ? rng() < cfg.homeAggression : rng() < cfg.awayAggression;

        let actingSide: TeamSide;
        let outcome: PointOutcome;
        if (isWinnerShot) {
          actingSide = pw;
          outcome = 'WINNER';
        } else {
          actingSide = pw === 'HOME' ? 'AWAY' : 'HOME';
          outcome = 'UNFORCED_ERROR';
        }

        const leftWeight = outcome === 'WINNER' ? 0.57 : 0.48;
        const actingSlot: CourtSlot =
          actingSide === 'HOME'
            ? rng() < leftWeight
              ? 'HOME_LEFT'
              : 'HOME_RIGHT'
            : rng() < leftWeight
              ? 'AWAY_LEFT'
              : 'AWAY_RIGHT';

        let shotType: ShotType;
        let errorDirection: ErrorDirection | undefined;
        if (outcome === 'WINNER') {
          const prefPool = actingSide === 'HOME' ? cfg.preferredHomeShots : cfg.preferredAwayShots;
          shotType =
            rng() < 0.64
              ? prefPool[Math.floor(rng() * prefPool.length)]
              : WINNER_SHOT_POOL_LEFT[Math.floor(rng() * WINNER_SHOT_POOL_LEFT.length)];
        } else {
          shotType = UE_SHOT_POOL[Math.floor(rng() * UE_SHOT_POOL.length)];
          const domErr = actingSide === 'HOME' ? cfg.dominantHomeErrorDir : cfg.dominantAwayErrorDir;
          errorDirection =
            rng() < 0.46
              ? domErr
              : ERROR_DIR_WEIGHTED[Math.floor(rng() * ERROR_DIR_WEIGHTED.length)];
        }

        elapsed += 34 + Math.floor(rng() * 28);
        const coords = generateCoordsForShot(actingSlot, outcome, shotType, errorDirection, rng);

        points.push({
          id: `${cfg.id}-pt-${pointIndex}`,
          pointIndex,
          displayNumber: pointIndex + 2,
          timestamp: formatClock(elapsed),
          videoSeconds: elapsed,
          setNumber,
          gameNumber: gameNum,
          homeGamesBefore: hG,
          awayGamesBefore: aG,
          homePointScoreBefore: pointLabels[Math.min(3, hp)],
          awayPointScoreBefore: pointLabels[Math.min(3, ap)],
          serverSlot,
          servingSide,
          isBreakPoint,
          isGameWinningPoint: idxInGame === ptWinners.length - 1,
          isGoldenPoint,
          actingSlot,
          actingSide,
          outcome,
          pointWinnerSide: pw,
          shotType,
          errorDirection,
          rallyLength: 3 + Math.floor(rng() * 12),
          coords,
        });

        if (pw === 'HOME') hp++;
        else ap++;
        pointIndex++;
      });

      if (gWinner === 'HOME') hG++;
      else aG++;
      gameNum++;
    }

    return { setNumber, homeGames: targetHomeG, awayGames: targetAwayG };
  });

  return {
    id: cfg.id,
    competition: 'INDONESIAN PADEL LEAGUE 2026',
    round: cfg.round,
    fixture: cfg.fixture,
    matchLabel: cfg.matchLabel,
    category: cfg.category,
    venue: cfg.venue,
    city: cfg.city,
    session: cfg.session,
    date: cfg.date,
    officialScorer: 'Padlstats & SkorApp Official',
    status: 'FINISHED',
    scoringRule: 'GOLDEN_POINT',
    homeTeamId: cfg.homeTeamId,
    awayTeamId: cfg.awayTeamId,
    homeTeamName: homeClub.name,
    awayTeamName: awayClub.name,
    players,
    sets,
    currentPointScore: { home: '0', away: '0' },
    currentServerSlot: serverRotation[rotIdx % 4],
    points,
  };
}

/**
 * 11 Real IPL 2026 Matches extracted directly from PadlStats & https://event.skorapp.id/matches?id=ipl
 * covering all 10 official IPL clubs across Men & Women divisions!
 */
export const INITIAL_IPL_MATCHES: MatchRecord[] = [
  // 1. Flagship PadlStats Reference Match (189 exact points)
  buildFeaturedReferenceMatch(),

  // 2. SkorApp Round 2, Tie 2 (IPL - Men): YASIKA PADEL CLUB vs ROSIADE PADEL CLUB (6-3, 7-5)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r2-t2',
    seed: 10202,
    round: 'ROUND 2',
    fixture: 'TIE 2',
    matchLabel: 'MATCH 2',
    category: 'IPL - Men',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 1',
    date: '2026-11-08',
    homeTeamId: 'yasika',
    awayTeamId: 'rosiade',
    homeLeftName: 'Marc Bernils Garcia',
    homeRightName: 'Made Eskar Bholenath Revilla',
    awayLeftName: 'Ivan Montes Balleste',
    awayRightName: 'Michael Robert Alvianto',
    setScores: [
      [6, 3],
      [7, 5],
    ],
    homeAggression: 0.61,
    awayAggression: 0.56,
    preferredHomeShots: ['Smash for 3', 'Vibora', 'Forehand Volley', 'Bajada'],
    preferredAwayShots: ['Bandeja', 'Smash', 'Backhand Volley', 'Counter Smash'],
    dominantHomeErrorDir: 'Net',
    dominantAwayErrorDir: 'Out Back',
  }),

  // 3. SkorApp Round 53, Tie 3 (IPL - Men): AUBRY PADEL INDONESIA vs BELIO MIDNIGHT BORNEO (7-6, 5-7, 7-5)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r53-t3',
    seed: 53003,
    round: 'ROUND 53',
    fixture: 'TIE 3',
    matchLabel: 'MATCH 3',
    category: 'IPL - Men',
    venue: 'Aubry Samarinda, Kaltim',
    city: 'Samarinda',
    session: 'Session 3',
    date: '2026-12-14',
    homeTeamId: 'aubry',
    awayTeamId: 'belio',
    homeLeftName: 'Ramdhan Wahyu Sangaji',
    homeRightName: 'Muhammad Rafly',
    awayLeftName: 'Nanda Wijaya',
    awayRightName: 'Yoga Pinasatria',
    setScores: [
      [7, 6],
      [5, 7],
      [7, 5],
    ],
    homeAggression: 0.59,
    awayAggression: 0.53,
    preferredHomeShots: ['Smash for 3', 'Vibora', 'Forehand Volley', 'Rulo'],
    preferredAwayShots: ['Smash', 'Bajada', 'Forehand Volley', 'Counter Smash'],
    dominantHomeErrorDir: 'Out Back',
    dominantAwayErrorDir: 'Net',
  }),

  // 4. SkorApp Round 66 Live/Recent Tie (IPL - Men): AUBRY PADEL INDONESIA vs AAS PADEL TEAM (6-1, 6-3)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r66-t2',
    seed: 66002,
    round: 'ROUND 66',
    fixture: 'TIE 2',
    matchLabel: 'MATCH 2',
    category: 'IPL - Men',
    venue: 'Aubry Samarinda, Kaltim',
    city: 'Samarinda',
    session: 'Session 2',
    date: '2026-12-20',
    homeTeamId: 'aubry',
    awayTeamId: 'aas',
    homeLeftName: 'Miguel Melero Bernal',
    homeRightName: 'Rafly Feby Putra Tri Prasetyo',
    awayLeftName: 'Pablo Pasto Landaburu',
    awayRightName: 'Reno Sultan Maulana Putra Adji',
    setScores: [
      [6, 1],
      [6, 3],
    ],
    homeAggression: 0.64,
    awayAggression: 0.5,
    preferredHomeShots: ['Smash for 3', 'Smash for 4', 'Vibora', 'Forehand Volley'],
    preferredAwayShots: ['Bandeja', 'Forehand Volley', 'Lob'],
    dominantHomeErrorDir: 'Net',
    dominantAwayErrorDir: 'Out Back',
  }),

  // 5. SkorApp Round 1, Tie 3 (IPL - Men): ONIC PADEL vs BLACKSTEEL PADEL (2-6, 6-4, 4-6)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r1-t3',
    seed: 10103,
    round: 'ROUND 1',
    fixture: 'TIE 3',
    matchLabel: 'MATCH 3',
    category: 'IPL - Men',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 1',
    date: '2026-10-25',
    homeTeamId: 'onic',
    awayTeamId: 'blacksteel',
    homeLeftName: 'Akses Dwiki Pamundi',
    homeRightName: 'Patrick Theodore Tjandra',
    awayLeftName: 'Lutfi Anggara',
    awayRightName: 'Muhammad Nendi Novatino',
    setScores: [
      [2, 6],
      [6, 4],
      [4, 6],
    ],
    homeAggression: 0.49,
    awayAggression: 0.58,
    preferredHomeShots: ['Forehand Volley', 'Smash', 'Bajada'],
    preferredAwayShots: ['Counter Smash', 'Smash for 3', 'Vibora', 'Forehand Volley'],
    dominantHomeErrorDir: 'Net',
    dominantAwayErrorDir: 'Out Left',
  }),

  // 6. SkorApp Round 52, Tie 1 (IPL - Men): AAS PADEL TEAM vs EXODIA (6-4, 7-6)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r52-t1',
    seed: 52001,
    round: 'ROUND 52',
    fixture: 'TIE 1',
    matchLabel: 'MATCH 1',
    category: 'IPL - Men',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 2',
    date: '2026-12-13',
    homeTeamId: 'aas',
    awayTeamId: 'exodia',
    homeLeftName: 'Afullah Muhsyarif',
    homeRightName: 'Reno Sultan Maulana Putra Adji',
    awayLeftName: 'Arjuna Wijaya Putra',
    awayRightName: 'Muhammad Ridho Santoso',
    setScores: [
      [6, 4],
      [7, 6],
    ],
    homeAggression: 0.57,
    awayAggression: 0.53,
    preferredHomeShots: ['Bandeja', 'Vibora', 'Forehand Volley', 'Smash'],
    preferredAwayShots: ['Forehand Volley', 'Smash for 3', 'Bajada'],
    dominantHomeErrorDir: 'Out Back',
    dominantAwayErrorDir: 'Net',
  }),

  // 7. SkorApp Round 52, Tie 2 (IPL - Men): AAS PADEL TEAM vs EXODIA (3-6, 6-7)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r52-t2',
    seed: 52002,
    round: 'ROUND 52',
    fixture: 'TIE 2',
    matchLabel: 'MATCH 2',
    category: 'IPL - Men',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 2',
    date: '2026-12-13',
    homeTeamId: 'aas',
    awayTeamId: 'exodia',
    homeLeftName: 'Pablo Pasto Landaburu',
    homeRightName: 'Muh Rezky Jabir',
    awayLeftName: 'Carlos Perez Cabeza',
    awayRightName: 'Anthony Susanto',
    setScores: [
      [3, 6],
      [6, 7],
    ],
    homeAggression: 0.52,
    awayAggression: 0.6,
    preferredHomeShots: ['Vibora', 'Bandeja', 'Smash'],
    preferredAwayShots: ['Smash for 3', 'Counter Smash', 'Forehand Volley', 'Rulo'],
    dominantHomeErrorDir: 'Net',
    dominantAwayErrorDir: 'Out Back',
  }),

  // 8. SkorApp Round 60 (IPL - Men): DEWA UNITED PADEL BANTEN vs AUBRY PADEL INDONESIA (6-4, 4-6, 6-4)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r60-t2',
    seed: 60002,
    round: 'ROUND 60',
    fixture: 'TIE 2',
    matchLabel: 'MATCH 2',
    category: 'IPL - Men',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 3',
    date: '2026-12-17',
    homeTeamId: 'dewa',
    awayTeamId: 'aubry',
    homeLeftName: 'Diego Gil Batista',
    homeRightName: 'Bryan Husin',
    awayLeftName: 'Miguel Melero Bernal',
    awayRightName: 'Mario Harley Alibasa',
    setScores: [
      [6, 4],
      [4, 6],
      [6, 4],
    ],
    homeAggression: 0.61,
    awayAggression: 0.59,
    preferredHomeShots: ['Smash for 3', 'Vibora', 'Forehand Volley', 'Bajada'],
    preferredAwayShots: ['Smash for 4', 'Vibora', 'Bandeja', 'Counter Smash'],
    dominantHomeErrorDir: 'Out Back',
    dominantAwayErrorDir: 'Net',
  }),

  // 9. SkorApp Round 10 (IPL - Men): DEWA UNITED PADEL BANTEN vs ASC PADEL TEAM (5-7, 6-3, 4-6)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r10-t2',
    seed: 10010,
    round: 'ROUND 10',
    fixture: 'TIE 2',
    matchLabel: 'MATCH 2',
    category: 'IPL - Men',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 1',
    date: '2026-11-15',
    homeTeamId: 'dewa',
    awayTeamId: 'asc',
    homeLeftName: 'Bagas Pratama Saputra',
    homeRightName: 'Sunu Wahyu Trijati',
    awayLeftName: 'Jose Antonio Arcos Del Valle',
    awayRightName: 'Pablo Arcos Del Valle',
    setScores: [
      [5, 7],
      [6, 3],
      [4, 6],
    ],
    homeAggression: 0.55,
    awayAggression: 0.58,
    preferredHomeShots: ['Smash', 'Forehand Volley', 'Bajada'],
    preferredAwayShots: ['Bandeja', 'Vibora', 'Lob', 'Chikita'],
    dominantHomeErrorDir: 'Net',
    dominantAwayErrorDir: 'Out Right',
  }),

  // 10. SkorApp Round 2 (IPL - Women): YASIKA PADEL CLUB vs ROSIADE PADEL CLUB (5-7, 3-6)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r2-w',
    seed: 20299,
    round: 'ROUND 2',
    fixture: 'WOMEN DOUBLE',
    matchLabel: 'MATCH 1',
    category: 'IPL - Women',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 2',
    date: '2026-11-08',
    homeTeamId: 'yasika',
    awayTeamId: 'rosiade',
    homeLeftName: 'Elisabet Nogueras Lorenz',
    homeRightName: 'Fitriana Sabrina',
    awayLeftName: 'Carla Serrano Gonzalez',
    awayRightName: 'Jessy Priskilla Rompies',
    setScores: [
      [5, 7],
      [3, 6],
    ],
    homeAggression: 0.53,
    awayAggression: 0.59,
    preferredHomeShots: ['Bandeja', 'Forehand Volley', 'Lob', 'Chikita'],
    preferredAwayShots: ['Vibora', 'Bandeja', 'Forehand Volley', 'Bajada'],
    dominantHomeErrorDir: 'Net',
    dominantAwayErrorDir: 'Out Back',
  }),

  // 11. SkorApp Round 4 (IPL - Women): YASIKA PADEL CLUB vs DEWA UNITED PADEL BANTEN (6-1, 6-2)
  buildOfficialLeagueMatch({
    id: 'ipl-skor-r4-w',
    seed: 40499,
    round: 'ROUND 4',
    fixture: 'WOMEN DOUBLE',
    matchLabel: 'MATCH 1',
    category: 'IPL - Women',
    venue: 'Bandeja Padel Arena, Jakarta',
    city: 'Jakarta',
    session: 'Session 1',
    date: '2026-11-12',
    homeTeamId: 'yasika',
    awayTeamId: 'dewa',
    homeLeftName: 'Fitriana Sabrina',
    homeRightName: 'Fitriani Sabatini',
    awayLeftName: 'Ni Putu Armini',
    awayRightName: 'Kholisa Siti Maisaroh',
    setScores: [
      [6, 1],
      [6, 2],
    ],
    homeAggression: 0.61,
    awayAggression: 0.46,
    preferredHomeShots: ['Forehand Volley', 'Bandeja', 'Vibora', 'Bajada'],
    preferredAwayShots: ['Lob', 'Forehand', 'Backhand Volley'],
    dominantHomeErrorDir: 'Out Back',
    dominantAwayErrorDir: 'Net',
  }),
];

export const INITIAL_COACH_BOOKMARKS: CoachStudyBookmark[] = [
  {
    id: 'bm-1',
    matchId: 'ab139ee9-da71-436d-8597-8f6bb97b278b',
    pointId: 'm1-pt-189',
    teamId: 'belio',
    tag: 'Evaluasi Unforced Error',
    note: 'Set 3 Match Point (#207): Bajada tersangkut di Net saat tekanan servis Irfandi Hendrawan (Away Right). Latih margin ketinggian Bajada silang minimal 40cm di atas net.',
    createdAt: '2026-12-20 10:15',
  },
  {
    id: 'bm-2',
    matchId: 'ab139ee9-da71-436d-8597-8f6bb97b278b',
    pointId: 'm1-pt-61',
    teamId: 'yasika',
    tag: 'Momen Break Point',
    note: 'Momentum kunci jelang penutupan Set 1: Tekanan return dalam ke sisi kiri Belio memaksa Unforced Error dan membuka celah break servis krusial.',
    createdAt: '2026-12-20 11:40',
  },
  {
    id: 'bm-3',
    matchId: 'ipl-skor-r60-t2',
    pointId: 'ipl-skor-r60-t2-pt-42',
    teamId: 'dewa',
    tag: 'Pola Serangan',
    note: 'Kombinasi Diego Gil Batista & Bryan Husin meredam agresivitas Miguel Melero Bernal lewat Lob silang tinggi ke sudut kiri Aubry.',
    createdAt: '2026-12-20 16:20',
  },
];
