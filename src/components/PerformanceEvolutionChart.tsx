import React, { useMemo, useRef, useState } from 'react';
import type { CourtSlot, MatchPeriod, MatchPointEvent, MatchRecord } from '../types/padel';
import { computePerformanceEvolution } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';

interface PerformanceEvolutionChartProps {
  match: MatchRecord;
  period: MatchPeriod;
  onPeriodChange: (p: MatchPeriod) => void;
  onSelectPoint?: (pt: MatchPointEvent) => void;
}

export const PerformanceEvolutionChart: React.FC<PerformanceEvolutionChartProps> = ({
  match,
  period,
  onPeriodChange,
  onSelectPoint,
}) => {
  const { t, formatOutcome } = useLanguage();
  const [perspective, setPerspective] = useState<'INDIVIDUAL' | 'PAIR'>('PAIR');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const series = useMemo(() => computePerformanceEvolution(match, period), [match, period]);
  const hasSet3 = useMemo(() => match.points.some((p) => p.setNumber === 3), [match.points]);

  const { minY, maxY, yTicks } = useMemo(() => {
    let minVal = -2;
    let maxVal = 2;

    for (const d of series) {
      if (perspective === 'PAIR') {
        minVal = Math.min(minVal, d.homePairDiff, d.awayPairDiff);
        maxVal = Math.max(maxVal, d.homePairDiff, d.awayPairDiff);
      } else {
        for (const sl of ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]) {
          minVal = Math.min(minVal, d.playerDiffs[sl]);
          maxVal = Math.max(maxVal, d.playerDiffs[sl]);
        }
      }
    }

    const absMax = Math.max(Math.abs(minVal), Math.abs(maxVal), 4);
    const step = absMax <= 6 ? 3 : absMax <= 10 ? 5 : absMax <= 14 ? 6 : 8;
    const bound = Math.ceil(absMax / step) * step;

    const ticks: number[] = [];
    for (let v = -bound; v <= bound; v += step) {
      ticks.push(v);
    }

    return { minY: -bound, maxY: bound, yTicks: ticks };
  }, [series, perspective]);

  const width = 560;
  const height = 290;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxStep = Math.max(1, series.length - 1);

  const toX = (stepIdx: number) => padLeft + (stepIdx / maxStep) * plotW;
  const toY = (val: number) => {
    const ratio = (val - minY) / Math.max(1, maxY - minY);
    return padTop + plotH - ratio * plotH;
  };

  const buildSteppedPath = (extractor: (d: (typeof series)[number]) => number): string => {
    if (series.length === 0) return '';
    let path = `M ${toX(0).toFixed(1)} ${toY(extractor(series[0])).toFixed(1)}`;
    for (let i = 1; i < series.length; i++) {
      const prevY = toY(extractor(series[i - 1]));
      const currX = toX(i);
      const currY = toY(extractor(series[i]));
      path += ` L ${currX.toFixed(1)} ${prevY.toFixed(1)} L ${currX.toFixed(1)} ${currY.toFixed(1)}`;
    }
    return path;
  };

  const xTicks = useMemo(() => {
    const total = series.length - 1;
    if (total <= 0) return [];
    if (total <= 45) {
      const mid = Math.round(total / 2);
      return Array.from(new Set([Math.round(total / 3), mid, total])).filter((n) => n > 0);
    }
    const step = total > 140 ? 50 : total > 75 ? 25 : 20;
    const out: number[] = [];
    for (let k = step; k < total - 10; k += step) {
      out.push(k);
    }
    out.push(total);
    return out;
  }, [series.length]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current || series.length <= 1) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padLeft, Math.min(width - padRight, relX));
    const idx = Math.round(((clamped - padLeft) / plotW) * maxStep);
    setHoverIdx(Math.max(1, Math.min(maxStep, idx)));
  };

  const hoveredData = hoverIdx !== null ? series[hoverIdx] : null;
  const hoveredPt = hoveredData?.pointEvent;

  const periodOptions: Array<{ key: MatchPeriod; label: string; disabled?: boolean }> = [
    { key: 'ALL', label: t('Semua set', 'Whole match') },
    { key: 'SET_1', label: 'Set 1' },
    { key: 'SET_2', label: 'Set 2' },
    { key: 'SET_3', label: 'Set 3', disabled: !hasSet3 },
  ];

  return (
    <div className="flex flex-col">
      <h2 className="font-serif-display text-lg font-semibold text-[#1E2420] mb-3">
        {t('Perjalanan momentum permainan', 'Performance evolution')}
      </h2>

      <div className="card-human rounded-2xl p-5 flex-1 flex flex-col justify-between">
        {/* Filter Pills Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div
            role="tablist"
            aria-label="Match period"
            className="inline-flex items-center bg-[#F3EFE7] p-1 rounded-full border border-[#E5DFD3]"
          >
            {periodOptions.map((opt) => {
              if (opt.disabled) return null;
              const active = period === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    onPeriodChange(opt.key);
                    setHoverIdx(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#1E2420] shadow-xs'
                      : 'text-[#68706A] hover:text-[#1E2420]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div
            role="tablist"
            aria-label="Analysis perspective"
            className="inline-flex items-center bg-[#F3EFE7] p-1 rounded-full border border-[#E5DFD3]"
          >
            <button
              type="button"
              onClick={() => setPerspective('INDIVIDUAL')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                perspective === 'INDIVIDUAL'
                  ? 'bg-white text-[#1E2420] shadow-xs'
                  : 'text-[#68706A] hover:text-[#1E2420]'
              }`}
            >
              {t('Individu', 'Individual')}
            </button>
            <button
              type="button"
              onClick={() => setPerspective('PAIR')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                perspective === 'PAIR'
                  ? 'bg-white text-[#1E2420] shadow-xs'
                  : 'text-[#68706A] hover:text-[#1E2420]'
              }`}
            >
              {t('Pasangan', 'Pair')}
            </button>
          </div>
        </div>

        {/* Stepped Line SVG Surface */}
        <div className="relative select-none">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto overflow-visible cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverIdx(null)}
            onClick={() => {
              if (hoveredPt && onSelectPoint) onSelectPoint(hoveredPt);
            }}
          >
            {yTicks.map((tick) => {
              const y = toY(tick);
              const isZero = tick === 0;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke={isZero ? '#CFC8B8' : '#EFEBE2'}
                    strokeWidth={isZero ? 1.3 : 1}
                    strokeDasharray={isZero ? '4 3' : undefined}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#7A827C] text-[10.5px] font-mono-num"
                  >
                    {tick > 0 ? `+${tick}` : tick}
                  </text>
                </g>
              );
            })}

            {xTicks.map((xt) => {
              const x = toX(xt);
              return (
                <g key={xt}>
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={height - padBottom}
                    stroke="#F4F0E7"
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-[#88908A] text-[10.5px] font-mono-num"
                  >
                    #{xt}
                  </text>
                </g>
              );
            })}

            {perspective === 'PAIR' ? (
              <>
                <path
                  d={buildSteppedPath((d) => d.homePairDiff)}
                  fill="none"
                  stroke="#2B6CB0"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
                <path
                  d={buildSteppedPath((d) => d.awayPairDiff)}
                  fill="none"
                  stroke="#216E4E"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
              </>
            ) : (
              (['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((slot) => (
                <path
                  key={slot}
                  d={buildSteppedPath((d) => d.playerDiffs[slot])}
                  fill="none"
                  stroke={match.players[slot].color}
                  strokeWidth={2.3}
                  strokeLinejoin="round"
                />
              ))
            )}

            {hoveredData && hoverIdx !== null && (
              <g>
                <line
                  x1={toX(hoverIdx)}
                  y1={padTop}
                  x2={toX(hoverIdx)}
                  y2={height - padBottom}
                  stroke="#A8A295"
                  strokeWidth={1.2}
                />
                {perspective === 'PAIR' ? (
                  <>
                    <circle
                      cx={toX(hoverIdx)}
                      cy={toY(hoveredData.homePairDiff)}
                      r={4.5}
                      fill="#2B6CB0"
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                    <circle
                      cx={toX(hoverIdx)}
                      cy={toY(hoveredData.awayPairDiff)}
                      r={4.5}
                      fill="#216E4E"
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                  </>
                ) : (
                  (['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((sl) => (
                    <circle
                      key={sl}
                      cx={toX(hoverIdx)}
                      cy={toY(hoveredData.playerDiffs[sl])}
                      r={4}
                      fill={match.players[sl].color}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  ))
                )}
              </g>
            )}
          </svg>

          {/* Floating Tooltip Card */}
          {hoveredData && hoveredPt && hoverIdx !== null && (
            <div
              style={{
                left: hoverIdx / maxStep > 0.56 ? '8%' : '42%',
                top: '16%',
              }}
              className="pointer-events-none absolute z-20 bg-white/97 backdrop-blur-xs border border-[#E5DFD3] rounded-2xl px-3.5 py-2.5 shadow-md min-w-[235px] text-xs"
            >
              <div className="font-semibold text-[#1E2420] mb-0.5 flex items-center justify-between gap-3">
                <span>
                  {t('Poin', 'Point')} #{hoverIdx} · Set {hoveredPt.setNumber}, Game{' '}
                  {hoveredPt.gameNumber}
                </span>
                <span className="font-mono-num text-[10px] text-[#68706A]">
                  {hoveredPt.timestamp}
                </span>
              </div>
              <div className="text-[#4A524C] mb-1.5">
                {match.players[hoveredPt.actingSlot].name} ·{' '}
                <span
                  className={
                    hoveredPt.outcome === 'WINNER'
                      ? 'text-[#216E4E] font-semibold'
                      : 'text-[#B84A32] font-semibold'
                  }
                >
                  {formatOutcome(hoveredPt.outcome)}
                </span>{' '}
                <span className="text-[#68706A]">({hoveredPt.shotType})</span>
              </div>

              {perspective === 'PAIR' ? (
                <div className="space-y-0.5 border-t border-[#F0EBE1] pt-1.5 text-[11px] font-semibold">
                  <div className="text-[#2B6CB0]">
                    {match.homeTeamName}:{' '}
                    {hoveredData.homePairDiff > 0
                      ? `+${hoveredData.homePairDiff}`
                      : hoveredData.homePairDiff}
                  </div>
                  <div className="text-[#216E4E]">
                    {match.awayTeamName}:{' '}
                    {hoveredData.awayPairDiff > 0
                      ? `+${hoveredData.awayPairDiff}`
                      : hoveredData.awayPairDiff}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 border-t border-[#F0EBE1] pt-1.5 text-[11px] font-semibold">
                  {(['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((sl) => {
                    const val = hoveredData.playerDiffs[sl];
                    return (
                      <div key={sl} style={{ color: match.players[sl].color }} className="truncate">
                        {match.players[sl].shortName}: {val > 0 ? `+${val}` : val}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="mt-1 text-[10px] text-[#68706A]">
                {t('Klik grafik untuk melihat arah bola di lapangan', 'Click to view shot trajectory on court')}
              </div>
            </div>
          )}
        </div>

        {/* Chart Legend */}
        <div className="mt-3 pt-3 border-t border-[#F0EBE1]">
          {perspective === 'PAIR' ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 text-xs font-medium text-[#4A524C]">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-1 rounded-full bg-[#2B6CB0] inline-block" />
                <span>{match.homeTeamName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-1 rounded-full bg-[#216E4E] inline-block" />
                <span>{match.awayTeamName}</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-xs font-medium text-[#4A524C]">
              {(['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((sl) => (
                <div key={sl} className="flex items-center gap-2 truncate">
                  <span
                    className="w-3 h-1 rounded-full shrink-0 inline-block"
                    style={{ backgroundColor: match.players[sl].color }}
                  />
                  <span className="truncate">{match.players[sl].name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
