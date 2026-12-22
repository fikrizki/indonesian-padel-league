import React, { useEffect, useMemo, useState } from 'react';
import { slotLine } from './SlotKey';
import { Info, Play, RotateCcw, Target } from 'lucide-react';
import type {
  CourtCoordinates,
  CourtSlot,
  MatchPointEvent,
  MatchRecord,
} from '../types/padel';
import { useLanguage } from '../i18n/LanguageContext';

interface PadelCourtVisualizerProps {
  match: MatchRecord;
  points: MatchPointEvent[];
  selectedPoint?: MatchPointEvent | null;
  onSelectPoint?: (pt: MatchPointEvent) => void;
  mode: 'SHOT_MAP' | 'HEATMAP' | 'REPLAY' | 'RECORDER';
  recorderCoords?: CourtCoordinates | null;
  onRecorderClick?: (coords: CourtCoordinates) => void;
}

export const PadelCourtVisualizer: React.FC<PadelCourtVisualizerProps> = ({
  match,
  points,
  selectedPoint,
  onSelectPoint,
  mode,
  recorderCoords,
  onRecorderClick,
}) => {
  const { t, formatOutcome, formatErrorReason } = useLanguage();
  const [replayStep, setReplayStep] = useState<'ORIGIN' | 'FLIGHT' | 'IMPACT'>('IMPACT');
  const [recorderClickStage, setRecorderClickStage] = useState<'FROM' | 'TO'>('FROM');

  useEffect(() => {
    if (mode !== 'REPLAY' || !selectedPoint?.coords) return;
    setReplayStep('ORIGIN');
    const t1 = setTimeout(() => setReplayStep('FLIGHT'), 220);
    const t2 = setTimeout(() => setReplayStep('IMPACT'), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mode, selectedPoint]);

  const courtLeft = 30;
  const courtTop = 30;
  const courtW = 200;
  const courtH = 400;
  const netY = courtTop + courtH / 2;
  const homeServiceY = netY - 6.95 * 20;
  const awayServiceY = netY + 6.95 * 20;
  const centerX = courtLeft + courtW / 2;

  const mapX = (normX: number) => courtLeft + (normX / 100) * courtW;
  const mapY = (normY: number) => courtTop + (normY / 100) * courtH;

  const pointsWithCoords = useMemo(
    () =>
      points.filter(
        (p): p is MatchPointEvent & { coords: CourtCoordinates } => p.coords !== undefined
      ),
    [points]
  );

  const hasPlottedCoordinates = pointsWithCoords.length > 0;

  const zoneStats = useMemo(() => {
    const cells = [
      { id: 'H_BACK_L', x: courtLeft, y: courtTop, w: 100, h: 61, count: 0, winners: 0, errors: 0 },
      { id: 'H_BACK_R', x: centerX, y: courtTop, w: 100, h: 61, count: 0, winners: 0, errors: 0 },
      { id: 'H_NET_L', x: courtLeft, y: homeServiceY, w: 100, h: 139, count: 0, winners: 0, errors: 0 },
      { id: 'H_NET_R', x: centerX, y: homeServiceY, w: 100, h: 139, count: 0, winners: 0, errors: 0 },
      { id: 'A_NET_R', x: courtLeft, y: netY, w: 100, h: 139, count: 0, winners: 0, errors: 0 },
      { id: 'A_NET_L', x: centerX, y: netY, w: 100, h: 139, count: 0, winners: 0, errors: 0 },
      { id: 'A_BACK_R', x: courtLeft, y: awayServiceY, w: 100, h: 61, count: 0, winners: 0, errors: 0 },
      { id: 'A_BACK_L', x: centerX, y: awayServiceY, w: 100, h: 61, count: 0, winners: 0, errors: 0 },
    ];

    for (const pt of pointsWithCoords) {
      const px = mapX(pt.coords.toX);
      const py = mapY(pt.coords.toY);
      const target = cells.find(
        (c) => px >= c.x - 10 && px <= c.x + c.w + 10 && py >= c.y - 10 && py <= c.y + c.h + 10
      );
      if (target) {
        target.count++;
        if (pt.outcome === 'WINNER') target.winners++;
        else target.errors++;
      }
    }

    const maxCount = Math.max(1, ...cells.map((c) => c.count));
    return { cells, maxCount };
  }, [pointsWithCoords, homeServiceY, awayServiceY, centerX, netY]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'RECORDER' || !onRecorderClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * 260;
    const vy = ((e.clientY - rect.top) / rect.height) * 460;
    const normX = Math.max(1, Math.min(99, Math.round(((vx - courtLeft) / courtW) * 1000) / 10));
    const normY = Math.max(1, Math.min(99, Math.round(((vy - courtTop) / courtH) * 1000) / 10));

    const cur = recorderCoords || { fromX: normX, fromY: normY, toX: normX, toY: normY };
    if (recorderClickStage === 'FROM' || !recorderCoords) {
      onRecorderClick({ ...cur, fromX: normX, fromY: normY });
      setRecorderClickStage('TO');
    } else {
      onRecorderClick({ ...cur, toX: normX, toY: normY });
      setRecorderClickStage('FROM');
    }
  };

  const displayedPoints = useMemo(() => pointsWithCoords.slice(-75), [pointsWithCoords]);

  const playerBadgePositions: Record<CourtSlot, { x: number; y: number }> = {
    HOME_LEFT: { x: courtLeft + 50, y: courtTop + 95 },
    HOME_RIGHT: { x: centerX + 50, y: courtTop + 95 },
    AWAY_RIGHT: { x: courtLeft + 50, y: awayServiceY - 35 },
    AWAY_LEFT: { x: centerX + 50, y: awayServiceY - 35 },
  };

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-[330px] relative">
        <svg
          viewBox="0 0 260 460"
          onClick={handleSvgClick}
          className={`w-full h-auto select-none ${
            mode === 'RECORDER' ? 'cursor-crosshair' : ''
          }`}
        >
          <defs>
            <marker
              id="arrowWinHuman"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-win)" />
            </marker>
            <marker
              id="arrowErrHuman"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-loss)" />
            </marker>
          </defs>

          {/* Warm Soft Surround */}
          <rect
            x="6"
            y="6"
            width="248"
            height="448"
            rx="6"
            fill="var(--color-midnight)"
            stroke="var(--color-line)"
            strokeWidth="1.5"
          />

          <text
            x="130"
            y="21"
            textAnchor="middle"
            className="fill-sand text-[12px] font-semibold"
          >
            {match.homeTeamName}
          </text>
          <text
            x="130"
            y="447"
            textAnchor="middle"
            className="fill-sand text-[12px] font-semibold"
          >
            {match.awayTeamName}
          </text>

          {/* Main 10m x 20m Court */}
          <rect
            x={courtLeft}
            y={courtTop}
            width={courtW}
            height={courtH}
            fill="var(--color-dusk)"
            stroke="var(--color-ivory)"
            strokeWidth="1.8"
          />

          {/* 4m Tempered Glass Back & Corner Walls */}
          <path
            d={`M ${courtLeft} ${courtTop + 80} L ${courtLeft} ${courtTop} L ${courtLeft + courtW} ${courtTop} L ${courtLeft + courtW} ${courtTop + 80}`}
            fill="none"
            stroke="var(--color-gold-deep)"
            strokeWidth="4"
            strokeLinecap="square"
          />
          <path
            d={`M ${courtLeft} ${courtTop + courtH - 80} L ${courtLeft} ${courtTop + courtH} L ${courtLeft + courtW} ${courtTop + courtH} L ${courtLeft + courtW} ${courtTop + courtH - 80}`}
            fill="none"
            stroke="var(--color-gold-deep)"
            strokeWidth="4"
            strokeLinecap="square"
          />

          {/* Wire Mesh Fence */}
          <line
            x1={courtLeft}
            y1={courtTop + 80}
            x2={courtLeft}
            y2={courtTop + courtH - 80}
            stroke="var(--color-edge)"
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />
          <line
            x1={courtLeft + courtW}
            y1={courtTop + 80}
            x2={courtLeft + courtW}
            y2={courtTop + courtH - 80}
            stroke="var(--color-edge)"
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />

          {/* Service Boxes */}
          <line
            x1={courtLeft}
            y1={homeServiceY}
            x2={courtLeft + courtW}
            y2={homeServiceY}
            stroke="var(--color-stone)"
            strokeWidth="1.3"
            opacity="0.8"
          />
          <line
            x1={courtLeft}
            y1={awayServiceY}
            x2={courtLeft + courtW}
            y2={awayServiceY}
            stroke="var(--color-stone)"
            strokeWidth="1.3"
            opacity="0.8"
          />
          <line
            x1={centerX}
            y1={homeServiceY}
            x2={centerX}
            y2={awayServiceY}
            stroke="var(--color-stone)"
            strokeWidth="1.3"
            opacity="0.8"
          />

          {/* Net */}
          <line
            x1={courtLeft - 7}
            y1={netY}
            x2={courtLeft + courtW + 7}
            y2={netY}
            stroke="var(--color-ivory)"
            strokeWidth="3"
          />
          <circle cx={courtLeft - 7} cy={netY} r="3" fill="var(--color-ivory)" />
          <circle cx={courtLeft + courtW + 7} cy={netY} r="3" fill="var(--color-ivory)" />

          {/* Heatmap Mode ONLY when real coordinates exist */}
          {mode === 'HEATMAP' &&
            hasPlottedCoordinates &&
            zoneStats.cells.map((cell) => {
              const intensity = cell.count / zoneStats.maxCount;
              const winShare = cell.count > 0 ? Math.round((cell.winners / cell.count) * 100) : 0;
              return (
                <g key={cell.id}>
                  <rect
                    x={cell.x + 2}
                    y={cell.y + 2}
                    width={cell.w - 4}
                    height={cell.h - 4}
                    rx="6"
                    fill={winShare >= 50 ? 'var(--color-win)' : 'var(--color-loss)'}
                    fillOpacity={0.14 + intensity * 0.4}
                    stroke="var(--color-midnight)"
                    strokeOpacity="0.18"
                  />
                  <text
                    x={cell.x + cell.w / 2}
                    y={cell.y + cell.h / 2 - 3}
                    textAnchor="middle"
                    className="fill-ivory font-num text-xs font-semibold"
                  >
                    {cell.count} {t('bola', 'balls')}
                  </text>
                  <text
                    x={cell.x + cell.w / 2}
                    y={cell.y + cell.h / 2 + 11}
                    textAnchor="middle"
                    className="fill-sand text-xs"
                  >
                    {cell.winners}W, {cell.errors}E
                  </text>
                </g>
              );
            })}

          {/* Player Monograms & Court Slots */}
          {(['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((slot) => {
            const pos = playerBadgePositions[slot];
            const pl = match.players[slot];
            const isHighlightedActor = selectedPoint?.actingSlot === slot;
            return (
              <g key={slot} opacity={mode === 'HEATMAP' && hasPlottedCoordinates ? 0.35 : 0.92}>
                {isHighlightedActor && mode !== 'RECORDER' && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="16"
                    fill="none"
                    stroke="var(--color-gold-light)"
                    strokeWidth="2"
                  />
                )}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="11.5"
                  fill={slotLine(slot).stroke}
                  fillOpacity="0.92"
                  stroke="var(--color-midnight)"
                  strokeWidth="1.5"
                />
                <text
                  x={pos.x}
                  y={pos.y + 3.5}
                  textAnchor="middle"
                  className="fill-midnight text-[12px] font-bold"
                >
                  {pl.shortName
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 22}
                  textAnchor="middle"
                  className="fill-sand text-[12px] font-medium"
                >
                  {pl.shortName}
                </text>
              </g>
            );
          })}

          {/* Shot Map Trajectories ONLY when real coordinates exist */}
          {mode === 'SHOT_MAP' &&
            displayedPoints.map((pt) => {
              const isSelected = selectedPoint?.id === pt.id;
              const x1 = mapX(pt.coords.fromX);
              const y1 = mapY(pt.coords.fromY);
              const x2 = mapX(pt.coords.toX);
              const y2 = mapY(pt.coords.toY);
              const isWin = pt.outcome === 'WINNER';

              return (
                <g
                  key={pt.id}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onSelectPoint?.(pt);
                  }}
                  className="cursor-pointer"
                  opacity={selectedPoint ? (isSelected ? 1 : 0.25) : 0.78}
                >
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isWin ? 'var(--color-win)' : 'var(--color-loss)'}
                    strokeWidth={isSelected ? 2.6 : 1.5}
                    strokeDasharray={isWin ? undefined : '4 2.5'}
                    markerEnd={isWin ? 'url(#arrowWinHuman)' : 'url(#arrowErrHuman)'}
                  />
                  <circle
                    cx={x2}
                    cy={y2}
                    r={isSelected ? 5 : 3}
                    fill={isWin ? 'var(--color-win)' : 'var(--color-loss)'}
                    stroke="var(--color-midnight)"
                    strokeWidth={isSelected ? 1.6 : 0.8}
                  />
                </g>
              );
            })}

          {/* Replay Single Point ONLY when selectedPoint has real coordinates */}
          {mode === 'REPLAY' && selectedPoint?.coords && (
            <g>
              <circle
                cx={mapX(selectedPoint.coords.fromX)}
                cy={mapY(selectedPoint.coords.fromY)}
                r="8"
                fill={slotLine(selectedPoint.actingSlot).stroke}
                stroke="var(--color-midnight)"
                strokeWidth="2"
              />
              {replayStep !== 'ORIGIN' && (
                <line
                  x1={mapX(selectedPoint.coords.fromX)}
                  y1={mapY(selectedPoint.coords.fromY)}
                  x2={mapX(selectedPoint.coords.toX)}
                  y2={mapY(selectedPoint.coords.toY)}
                  stroke={selectedPoint.outcome === 'WINNER' ? 'var(--color-win)' : 'var(--color-loss)'}
                  strokeWidth="3"
                  strokeDasharray={selectedPoint.outcome === 'WINNER' ? undefined : '5 3'}
                  markerEnd={
                    selectedPoint.outcome === 'WINNER'
                      ? 'url(#arrowWinHuman)'
                      : 'url(#arrowErrHuman)'
                  }
                />
              )}
              {replayStep === 'IMPACT' && (
                <g>
                  <circle
                    cx={mapX(selectedPoint.coords.toX)}
                    cy={mapY(selectedPoint.coords.toY)}
                    r="11"
                    fill={selectedPoint.outcome === 'WINNER' ? 'var(--color-win)' : 'var(--color-loss)'}
                    fillOpacity="0.28"
                  />
                  <circle
                    cx={mapX(selectedPoint.coords.toX)}
                    cy={mapY(selectedPoint.coords.toY)}
                    r="5.5"
                    fill={selectedPoint.outcome === 'WINNER' ? 'var(--color-win)' : 'var(--color-loss)'}
                    stroke="var(--color-midnight)"
                    strokeWidth="2"
                  />
                </g>
              )}
            </g>
          )}

          {/* Recorder Interactive Plot */}
          {mode === 'RECORDER' && recorderCoords && (
            <g>
              <line
                x1={mapX(recorderCoords.fromX)}
                y1={mapY(recorderCoords.fromY)}
                x2={mapX(recorderCoords.toX)}
                y2={mapY(recorderCoords.toY)}
                stroke="var(--color-gold-light)"
                strokeWidth="2.6"
                markerEnd="url(#arrowWinHuman)"
              />
              <circle
                cx={mapX(recorderCoords.fromX)}
                cy={mapY(recorderCoords.fromY)}
                r="6"
                fill="var(--color-gold-deep)"
                stroke="var(--color-midnight)"
                strokeWidth="2"
              />
              <circle
                cx={mapX(recorderCoords.toX)}
                cy={mapY(recorderCoords.toY)}
                r="6"
                fill="var(--color-win)"
                stroke="var(--color-midnight)"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* Legend & Replay Controls */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone px-1">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-gold-deep inline-block" />{' '}
              {t('Kaca 4m', '4m Glass')}
            </span>
            {hasPlottedCoordinates && (
              <>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-win inline-block" />{' '}
                  {t('Winner', 'Winner')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-loss inline-block" />{' '}
                  {t('Error', 'Error')}
                </span>
              </>
            )}
          </div>

          {mode === 'REPLAY' && selectedPoint?.coords && (
            <button
              type="button"
              onClick={() => {
                setReplayStep('ORIGIN');
                setTimeout(() => setReplayStep('FLIGHT'), 180);
                setTimeout(() => setReplayStep('IMPACT'), 780);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-gold text-midnight font-semibold text-xs hover:bg-gold-light cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> {t('Putar ulang', 'Replay')}
            </button>
          )}

          {mode === 'RECORDER' && (
            <span className="inline-flex items-center gap-1 font-semibold text-gold">
              <Target className="w-3.5 h-3.5" />
              {recorderClickStage === 'FROM' || !recorderCoords
                ? t('1. Klik posisi memukul (opsional)', '1. Click hit position (optional)')
                : t('2. Klik titik jatuh bola', '2. Click landing spot')}
            </span>
          )}
        </div>
      </div>

      {/* Honest Data Availability Notice when source has no X/Y coordinates */}
      {mode !== 'RECORDER' && !hasPlottedCoordinates && (
        <div className="mt-3 w-full bg-dusk border border-line rounded-2xl p-3 text-xs text-sand flex items-start gap-2 leading-relaxed">
          <Info className="w-4 h-4 text-stone shrink-0 mt-0.5" />
          <span>
            {t(
              'Laga ini dicatat tanpa titik jatuh bola. Diagram menampilkan posisi keempat pemain di lapangan (lintasan bola hanya tampil bila diplot saat Input Skor).',
              'This match was recorded without ball landing spots. The diagram shows the four player court slots (trajectories appear only when plotted in the Scorer).'
            )}
          </span>
        </div>
      )}

      {/* Selected Point Context */}
      {selectedPoint && mode !== 'RECORDER' && (
        <div className="mt-3 w-full bg-night border border-line rounded-2xl p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-semibold text-ivory flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-gold" />
              #{selectedPoint.displayNumber}, {selectedPoint.timestamp}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                selectedPoint.outcome === 'WINNER'
                  ? 'bg-win/12 text-win'
                  : 'bg-loss/12 text-loss'
              }`}
            >
              {formatOutcome(selectedPoint.outcome)}
            </span>
          </div>
          <div className="text-sand">
            <strong className="text-ivory">
              {match.players[selectedPoint.actingSlot].name}
            </strong>
            {[
              '',
              selectedPoint.shotType,
              selectedPoint.errorDirection && formatErrorReason(selectedPoint.errorDirection),
              `${t('poin untuk', 'point to')} ${selectedPoint.pointWinnerSide === 'HOME' ? match.homeTeamName : match.awayTeamName}`,
              `Set ${selectedPoint.setNumber}`,
              `Game ${selectedPoint.gameNumber}`,
            ].filter((part) => part !== undefined).join(', ')}
            {selectedPoint.rallyLength !== undefined
              ? ` (${selectedPoint.rallyLength} ${t('pukulan', 'shots')})`
              : ''}
          </div>
        </div>
      )}
    </div>
  );
};
