import { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Bus, AlertTriangle } from 'lucide-react';
import {
  BUILDINGS,
  CAMPUS_INFO,
  GRAPH_EDGES,
  GRAPH_NODES,
  SHUTTLE_ROUTES,
} from '../data/campusData';

const CATEGORY_COLORS = {
  Academic: { fill: '#EFF6FF', stroke: '#2563EB', text: '#1E3A8A' },
  'Library & Study': { fill: '#F0FDFA', stroke: '#0F766E', text: '#134E4A' },
  'Dining & Commons': { fill: '#FFFBEB', stroke: '#D97706', text: '#78350F' },
  Recreation: { fill: '#F0FDF4', stroke: '#16A34A', text: '#14532D' },
  Transit: { fill: '#F8FAFC', stroke: '#334155', text: '#0F172A' },
  Services: { fill: '#F1F5F9', stroke: '#475569', text: '#1E293B' },
};

export default function InteractiveCampusMap({
  selectedBuildingId,
  onSelectBuilding,
  activeRoute,
  highlightedStepIndex,
  activeCategoryFilter = 'All',
  showShuttles = false,
  onToggleShuttles,
  activeBarriers = [],
  favoriteIds = [],
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });

  const activeEdgeIds = new Set((activeRoute?.edgesUsed || []).map((e) => e.id));
  const blockedEdgeIds = new Set(
    activeBarriers.filter((b) => b.active && b.edgeId).map((b) => b.edgeId)
  );

  const handleMouseDown = (e) => {
    if (e.target.closest('[data-building-card="true"]')) return;
    setDragging(true);
    setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (!dragging) return;
    const nextX = Math.max(-220, Math.min(220, e.clientX - dragOrigin.x));
    const nextY = Math.max(-160, Math.min(160, e.clientY - dragOrigin.y));
    setPan({ x: nextX, y: nextY });
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const activeStepEdge =
    activeRoute?.edgesUsed && highlightedStepIndex !== null && highlightedStepIndex !== undefined
      ? activeRoute.edgesUsed[highlightedStepIndex]
      : null;

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-2.5">
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="font-medium text-slate-900">Northbridge Cartographic View</span>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <span className="hidden sm:inline">Click any building to inspect or route</span>
        </div>

        <div className="flex items-center gap-2">
          {onToggleShuttles && (
            <button
              type="button"
              onClick={onToggleShuttles}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                showShuttles
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bus className="h-3.5 w-3.5" />
              Shuttle Loops
            </button>
          )}
          <div className="flex items-center rounded-lg border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out map"
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="px-2 font-mono text-xs text-slate-700 tabular-nums border-x border-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in map"
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset map view"
              className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-l border-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div
        className={`relative h-[420px] sm:h-[520px] lg:h-[580px] w-full overflow-hidden bg-slate-50 select-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg
          viewBox={`0 0 ${CAMPUS_INFO.mapWidth} ${CAMPUS_INFO.mapHeight}`}
          className="h-full w-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <defs>
            <pattern id="campus-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="0.8" />
            </pattern>
          </defs>

          {/* Background Cartographic Grid */}
          <rect width={CAMPUS_INFO.mapWidth} height={CAMPUS_INFO.mapHeight} fill="#F8FAFC" />
          <rect width={CAMPUS_INFO.mapWidth} height={CAMPUS_INFO.mapHeight} fill="url(#campus-grid)" />

          {/* Campus Landscape Zones & Quad Lawns */}
          <rect x="330" y="210" width="275" height="165" rx="18" fill="#ECFDF5" stroke="#D1FAE5" strokeWidth="1.5" />
          <text x="467" y="345" textAnchor="middle" className="fill-emerald-800/70 text-[11px] font-medium">
            Central Quad Lawn
          </text>

          <rect x="110" y="65" width="790" height="125" rx="22" fill="#F1F5F9" opacity="0.55" />
          <text x="132" y="83" className="fill-slate-400 text-[10px] font-medium">
            North Science District
          </text>

          <rect x="95" y="212" width="205" height="260" rx="18" fill="#F1F5F9" opacity="0.55" />
          <text x="115" y="226" className="fill-slate-400 text-[10px] font-medium">
            West Arts Commons
          </text>

          <rect x="615" y="315" width="335" height="225" rx="18" fill="#F0FDF4" opacity="0.55" />
          <text x="840" y="328" className="fill-emerald-700/60 text-[10px] font-medium">
            East Athletics Ridge
          </text>

          {/* Pedestrian Walkway Network */}
          <g>
            {GRAPH_EDGES.map((edge) => {
              const from = GRAPH_NODES[edge.from];
              const to = GRAPH_NODES[edge.to];
              const isRouteEdge = activeEdgeIds.has(edge.id);
              const isHighlightedStep = activeStepEdge?.id === edge.id;
              const isBlocked = blockedEdgeIds.has(edge.id);

              return (
                <g key={edge.id}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={
                      isHighlightedStep
                        ? '#EA580C'
                        : isRouteEdge
                        ? '#1D4ED8'
                        : isBlocked
                        ? '#D97706'
                        : edge.covered
                        ? '#64748B'
                        : '#CBD5E1'
                    }
                    strokeWidth={isHighlightedStep ? 6 : isRouteEdge ? 4.5 : edge.covered ? 3 : 2}
                    strokeDasharray={
                      isBlocked ? '4 4' : !edge.accessible && !isRouteEdge ? '2 3' : undefined
                    }
                    strokeLinecap="round"
                  />
                  {isBlocked && (
                    <g transform={`translate(${(from.x + to.x) / 2}, ${(from.y + to.y) / 2})`}>
                      <circle r="9" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        className="fill-amber-800 text-[10px] font-bold"
                      >
                        !
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* Optional Shuttle Route Overlays */}
          {showShuttles &&
            SHUTTLE_ROUTES.map((shuttle) => {
              const points = shuttle.stops.map((s) => `${s.x},${s.y}`).join(' ');
              return (
                <g key={shuttle.id}>
                  <polygon
                    points={points}
                    fill="none"
                    stroke={shuttle.color}
                    strokeWidth="2.5"
                    strokeDasharray="7 5"
                    opacity="0.75"
                  />
                  {shuttle.stops.map((stop, idx) => (
                    <circle
                      key={`${shuttle.id}_${idx}`}
                      cx={stop.x}
                      cy={stop.y}
                      r="5"
                      fill="#FFFFFF"
                      stroke={shuttle.color}
                      strokeWidth="2.5"
                    />
                  ))}
                </g>
              );
            })}

          {/* Building Footprints */}
          {BUILDINGS.map((building) => {
            const palette = CATEGORY_COLORS[building.category] || CATEGORY_COLORS.Services;
            const isSelected = selectedBuildingId === building.id;
            const isStart = activeRoute?.startBuilding?.id === building.id;
            const isEnd = activeRoute?.endBuilding?.id === building.id;
            const isDimmed =
              activeCategoryFilter !== 'All' && building.category !== activeCategoryFilter;
            const isFav = favoriteIds.includes(building.id);

            return (
              <g
                key={building.id}
                data-building-card="true"
                onClick={() => onSelectBuilding(building.id)}
                className="cursor-pointer"
                opacity={isDimmed ? 0.35 : 1}
              >
                <rect
                  x={building.x}
                  y={building.y}
                  width={building.width}
                  height={building.height}
                  rx="8"
                  fill={isSelected ? '#DBEAFE' : palette.fill}
                  stroke={
                    isEnd
                      ? '#16A34A'
                      : isStart
                      ? '#1D4ED8'
                      : isSelected
                      ? '#1D4ED8'
                      : palette.stroke
                  }
                  strokeWidth={isSelected || isStart || isEnd ? 2.5 : 1.5}
                />

                {/* Building Code */}
                <text
                  x={building.x + 10}
                  y={building.y + 20}
                  className="font-mono text-[11px] font-semibold"
                  fill={palette.text}
                >
                  {building.code}
                </text>

                {/* Favorite star indicator */}
                {isFav && (
                  <text
                    x={building.x + building.width - 18}
                    y={building.y + 20}
                    className="text-[11px]"
                    fill="#D97706"
                  >
                    ★
                  </text>
                )}

                {/* Building Short Name */}
                <text
                  x={building.x + building.width / 2}
                  y={building.y + building.height / 2 + 6}
                  textAnchor="middle"
                  className="text-[11px] font-semibold"
                  fill="#0F172A"
                >
                  {building.shortName}
                </text>

                {/* Route Origin / Destination Marker */}
                {isStart && (
                  <g transform={`translate(${building.x + building.width / 2}, ${building.y - 8})`}>
                    <rect x="-24" y="-12" width="48" height="18" rx="4" fill="#1D4ED8" />
                    <text y="0" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                      START
                    </text>
                  </g>
                )}
                {isEnd && (
                  <g transform={`translate(${building.x + building.width / 2}, ${building.y - 8})`}>
                    <rect x="-22" y="-12" width="44" height="18" rx="4" fill="#16A34A" />
                    <text y="0" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                      DEST
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Path Waypoint Nodes along active route */}
          {activeRoute?.pathNodeIds?.map((nodeId, idx) => {
            const node = GRAPH_NODES[nodeId];
            if (!node) return null;
            const isActiveStepNode =
              activeStepEdge &&
              (activeStepEdge.directionFrom === nodeId || activeStepEdge.directionTo === nodeId);

            return (
              <circle
                key={`${nodeId}_${idx}`}
                cx={node.x}
                cy={node.y}
                r={isActiveStepNode ? 6 : 4}
                fill={isActiveStepNode ? '#EA580C' : '#1D4ED8'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            );
          })}
        </svg>

        {/* Bottom Map Legend Bar */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] text-slate-600 shadow-xs">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-blue-700" /> Active Route
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-slate-500" /> Covered Walkway
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dotted border-slate-400" /> Stairs
            </span>
            {activeBarriers.some((b) => b.active) && (
              <span className="flex items-center gap-1 text-amber-700 font-medium">
                <AlertTriangle className="h-3 w-3" /> Barrier Notice
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
