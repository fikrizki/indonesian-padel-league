import type { CourtSlot, MatchRecord, TeamSide } from '../types/padel.ts';
import { computePeriodTeamComparison, computePlayerMatchStats } from './analyticsEngine.ts';
import { slotsOf } from './padelScoring.ts';

type T = (id: string, en: string) => string;

interface CardRow {
  label: string;
  home: string;
  away: string;
  /** Bar lengths, 0 to 1. */
  homeBar: number;
  awayBar: number;
}

interface CardPlayer {
  name: string;
  line: string;
  mvp: boolean;
}

export interface StatCard {
  title: string;
  stage: string;
  home: { name: string; pair: string };
  away: { name: string; pair: string };
  sets: Array<{ home: number; away: number; wonBy: TeamSide | null }>;
  live: string | null;
  rows: CardRow[];
  players: { home: CardPlayer[]; away: CardPlayer[] };
  foot: string;
  fileName: string;
}

const FILLER = /\b(PADEL|CLUB|TEAM|INDONESIA)\b/g;
/** Club name without the words every club shares, so it fits a narrow row. */
export const shortTeam = (name: string) => name.replace(FILLER, '').replace(/\s+/g, ' ').trim() || name;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What the shareable picture of a match says. */
export function statCard(match: MatchRecord, t: T): StatCard {
  const cmp = computePeriodTeamComparison(match);
  const stats = computePlayerMatchStats(match);
  const home = shortTeam(match.homeTeamName);
  const away = shortTeam(match.awayTeamName);
  const live = match.status === 'LIVE';

  const count = (label: string, h: number, a: number): CardRow => {
    const most = Math.max(h, a, 1);
    return { label, home: String(h), away: String(a), homeBar: h / most, awayBar: a / most };
  };
  const rate = (label: string, h: [number, number], a: [number, number]): CardRow => ({
    label,
    home: `${h[0]}/${h[1]}`,
    away: `${a[0]}/${a[1]}`,
    homeBar: h[1] ? h[0] / h[1] : 0,
    awayBar: a[1] ? a[0] / a[1] : 0,
  });
  const serve = cmp.pointsWonOnServePct;
  const { serviceGamesWon: sg, breakPoints: bp } = cmp;

  const pair = (side: TeamSide) => slotsOf(side).map((s: CourtSlot) => match.players[s].name);
  const players = (side: TeamSide) =>
    slotsOf(side).map((slot) => {
      const p = stats[slot];
      return {
        name: p.name,
        line: t(`${p.winners} winner, ${p.unforcedErrors} error`, `${p.winners} winners, ${p.unforcedErrors} errors`),
        mvp: p.isMvp && !live,
      };
    });

  return {
    title: 'Indonesian Padel League 2026',
    stage: [match.round.replace(/^round\s*/i, t('Ronde ', 'Round ')), match.matchLabel].filter(Boolean).join(', '),
    home: { name: home, pair: pair('HOME').join(' / ') },
    away: { name: away, pair: pair('AWAY').join(' / ') },
    sets: match.sets.map((s, i) => ({
      home: s.homeGames,
      away: s.awayGames,
      wonBy:
        (live && i === match.sets.length - 1) || s.homeGames === s.awayGames
          ? null
          : s.homeGames > s.awayGames ? 'HOME' : 'AWAY',
    })),
    live: live ? t('Sedang berlangsung', 'In progress') : null,
    rows: [
      count(t('Poin dimenangkan', 'Points won'), cmp.pointsWon.home, cmp.pointsWon.away),
      count(t('Winner', 'Winners'), cmp.winners.home, cmp.winners.away),
      count(t('Error sendiri', 'Unforced errors'), cmp.unforcedErrors.home, cmp.unforcedErrors.away),
      {
        label: t('Poin menang saat servis', 'Points won on serve'),
        home: `${serve.home}%`, away: `${serve.away}%`, homeBar: serve.home / 100, awayBar: serve.away / 100,
      },
      rate(t('Game servis menang', 'Service games won'), [sg.homeWon, sg.homeTotal], [sg.awayWon, sg.awayTotal]),
      rate(t('Break point berhasil', 'Break points won'), [bp.homeConv, bp.homeChances], [bp.awayConv, bp.awayChances]),
    ],
    players: { home: players('HOME'), away: players('AWAY') },
    foot: [match.venue, match.date].filter(Boolean).join(', '),
    fileName: `ipl-${slug(home)}-vs-${slug(away)}.png`,
  };
}

const W = 1080;
const H = 1350;
const INK = '#10294a';
const COURT = '#1a5ca8';
const WHITE = '#ffffff';
const BALL = '#dcf04a';
const SOFT = '#b9cbe2';

/**
 * The comparison is laid out on a court seen from above: the net is the axis,
 * bars grow from it into each pair's half, and totals stand behind the service lines.
 */
export async function drawStatCard(card: StatCard): Promise<File> {
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all([500, 700].map((w) => document.fonts.load(`${w} 40px ${family}`).catch(() => [])));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;

  const text = (
    s: string, x: number, y: number, size: number,
    { weight = 500, color = WHITE, align = 'left', max = W }:
      { weight?: number; color?: string; align?: CanvasTextAlign; max?: number } = {}
  ) => {
    c.fillStyle = color;
    c.textAlign = align;
    const font = (px: number) => (c.font = `${weight} ${px}px ${family}`);
    font(size);
    let px = size;
    while (c.measureText(s).width > max && px > size * 0.7) font((px -= 1));
    let out = s;
    while (c.measureText(out).width > max && out.length > 2) out = `${out.slice(0, -2).trimEnd()}…`;
    c.fillText(out, x, y);
    return c.measureText(out).width;
  };
  const line = (x1: number, y1: number, x2: number, y2: number, width: number) => {
    c.strokeStyle = WHITE;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };

  c.fillStyle = INK;
  c.fillRect(0, 0, W, H);
  const L = 60;
  const R = W - L;

  text(card.title, L, 92, 32, { weight: 700, max: 560 });
  text(card.live ?? card.stage, R, 92, 32, { color: card.live ? BALL : SOFT, align: 'right', max: 380 });

  const setX = (i: number) => R - 26 - (card.sets.length - 1 - i) * 92;
  const nameMax = setX(0) - 60 - (L + 28);
  ([['HOME', card.home, 190], ['AWAY', card.away, 324]] as const).forEach(([side, team, y]) => {
    c.fillStyle = side === 'HOME' ? WHITE : BALL;
    c.fillRect(L, y - 42, 10, 92);
    text(team.name, L + 32, y, 54, { weight: 700, max: nameMax });
    text(team.pair, L + 32, y + 46, 32, { color: SOFT, max: nameMax });
    card.sets.forEach((s, i) => {
      const won = s.wonBy === side;
      text(String(side === 'HOME' ? s.home : s.away), setX(i), y + 26, 78, {
        weight: won ? 700 : 500, color: won ? WHITE : SOFT, align: 'center',
      });
    });
  });

  const top = 420;
  const rowH = 94;
  const bottom = top + rowH * card.rows.length + 16;
  const mid = W / 2;
  const service = 318;
  c.fillStyle = COURT;
  c.fillRect(L, top, R - L, bottom - top);
  c.strokeStyle = WHITE;
  c.lineWidth = 5;
  c.strokeRect(L, top, R - L, bottom - top);
  line(mid - service, top, mid - service, bottom, 3);
  line(mid + service, top, mid + service, bottom, 3);
  line(mid, top - 14, mid, bottom + 14, 7);

  card.rows.forEach((r, i) => {
    const y = top + 8 + i * rowH;
    c.font = `500 31px ${family}`;
    const half = c.measureText(r.label).width / 2 + 16;
    c.fillStyle = COURT;
    c.fillRect(mid - half, y + 12, half * 2, 42);
    text(r.label, mid, y + 44, 31, { align: 'center' });
    const full = service - 26;
    c.fillStyle = WHITE;
    c.fillRect(mid - 4 - r.homeBar * full, y + 62, r.homeBar * full, 20);
    c.fillStyle = BALL;
    c.fillRect(mid + 4, y + 62, r.awayBar * full, 20);
    const numbers = (L + mid - service) / 2;
    text(r.home, numbers, y + 67, 46, { weight: 700, align: 'center', max: 138 });
    text(r.away, W - numbers, y + 67, 46, { weight: 700, color: BALL, align: 'center', max: 138 });
  });

  const people = bottom + 70;
  ([['home', L], ['away', mid + 24]] as const).forEach(([side, x]) => {
    card.players[side].forEach((p, i) => {
      const y = people + i * 100;
      text(p.name, x, y, 36, { weight: 700, color: side === 'home' ? WHITE : BALL, max: 440 });
      const w = text(p.line, x, y + 42, 31, { color: SOFT, max: 340 });
      if (p.mvp) {
        c.fillStyle = WHITE;
        c.fillRect(x + w + 16, y + 12, 80, 38);
        text('MVP', x + w + 56, y + 41, 28, { weight: 700, color: INK, align: 'center' });
      }
    });
  });

  text(card.foot, L, H - 48, 29, { color: SOFT, max: R - L });

  const blob = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(new Error('No image'))), 'image/png')
  );
  return new File([blob], card.fileName, { type: 'image/png' });
}
