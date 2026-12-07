import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Footprints,
  MapPin,
  ShieldCheck,
  Star,
  Trash2,
  Umbrella,
  Zap,
} from 'lucide-react';
import InteractiveCampusMap from '../components/InteractiveCampusMap';
import BuildingVisual from '../components/BuildingVisual';
import { BUILDING_CATEGORIES, BUILDINGS, PACE_OPTIONS } from '../data/campusData';
import { findShortestPath, isBuildingOpenAtHour } from '../utils/pathfinding';
import { predictBuildingOccupancy } from '../utils/smartAssistant';

export default function MapExplorerPage({
  routeState,
  onChangeRouteState,
  preferences,
  activeBarriers,
  favoriteIds,
  onToggleFavorite,
  savedRoutes,
  onSaveRoute,
  onDeleteSavedRoute,
}) {
  const [selectedBuildingId, setSelectedBuildingId] = useState(routeState.toId || 'library');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showShuttles, setShowShuttles] = useState(false);
  const [guidedStep, setGuidedStep] = useState(null);
  const [saveToast, setSaveToast] = useState('');

  const paceSpeed = PACE_OPTIONS[preferences.pace]?.metersPerMin || 82;

  const computedRoute = useMemo(() => {
    return findShortestPath({
      startBuildingId: routeState.fromId,
      endBuildingId: routeState.toId,
      mode: routeState.mode,
      paceMetersPerMin: paceSpeed,
      activeBarriers,
    });
  }, [routeState.fromId, routeState.toId, routeState.mode, paceSpeed, activeBarriers]);

  const selectedBuilding = useMemo(
    () => BUILDINGS.find((b) => b.id === selectedBuildingId) || BUILDINGS[0],
    [selectedBuildingId]
  );

  const occupancy = predictBuildingOccupancy(selectedBuilding, preferences.simulatedHour);
  const isOpenNow = isBuildingOpenAtHour(selectedBuilding, preferences.simulatedHour);
  const isFav = favoriteIds.includes(selectedBuilding.id);

  const handleSwap = () => {
    setGuidedStep(null);
    onChangeRouteState({
      ...routeState,
      fromId: routeState.toId,
      toId: routeState.fromId,
    });
  };

  const handleSaveCurrentRoute = () => {
    if (!computedRoute.found || computedRoute.sameBuilding) return;
    const fromB = BUILDINGS.find((b) => b.id === routeState.fromId);
    const toB = BUILDINGS.find((b) => b.id === routeState.toId);
    onSaveRoute({
      id: `sr_${Date.now()}`,
      fromId: routeState.fromId,
      toId: routeState.toId,
      mode: routeState.mode,
      label: `${fromB?.code || ''} → ${toB?.code || ''}`,
    });
    setSaveToast('Route saved to your quick list.');
    window.setTimeout(() => setSaveToast(''), 2500);
  };

  const handleSelectBuildingFromMap = (buildingId) => {
    setSelectedBuildingId(buildingId);
  };

  return (
    <div className="space-y-6">
      {/* Category Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
          {BUILDING_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === category
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-600 tabular-nums">
          {BUILDINGS.filter((b) => isBuildingOpenAtHour(b, preferences.simulatedHour)).length} of{' '}
          {BUILDINGS.length} campus buildings open
        </div>
      </div>

      {/* Primary Workspace Split: Map Canvas + Route & Inspector Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          <InteractiveCampusMap
            selectedBuildingId={selectedBuildingId}
            onSelectBuilding={handleSelectBuildingFromMap}
            activeRoute={computedRoute.found ? computedRoute : null}
            highlightedStepIndex={guidedStep}
            activeCategoryFilter={categoryFilter}
            showShuttles={showShuttles}
            onToggleShuttles={() => setShowShuttles((prev) => !prev)}
            activeBarriers={activeBarriers}
            favoriteIds={favoriteIds}
          />

          {/* Turn-by-Turn Directions Strip */}
          {computedRoute.found && !computedRoute.sameBuilding && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Turn-by-Turn Walking Directions
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {computedRoute.startBuilding.name} to {computedRoute.endBuilding.name}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setGuidedStep((prev) =>
                        prev === null ? 0 : Math.max(0, prev - 1)
                      )
                    }
                    disabled={guidedStep === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGuidedStep((prev) =>
                        prev === null
                          ? 0
                          : Math.min(computedRoute.steps.length - 1, prev + 1)
                      )
                    }
                    disabled={guidedStep === computedRoute.steps.length - 1}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    {guidedStep === null ? 'Highlight Steps' : 'Next Step'}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  {guidedStep !== null && (
                    <button
                      type="button"
                      onClick={() => setGuidedStep(null)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 px-2 py-1.5 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <ol className="divide-y divide-slate-100 mt-2">
                {computedRoute.steps.map((step, index) => {
                  const isActive = guidedStep === index;
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => setGuidedStep(index)}
                        className={`w-full flex items-start justify-between gap-4 py-3 px-2 text-left rounded-lg transition-colors cursor-pointer ${
                          isActive ? 'bg-orange-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums ${
                              isActive
                                ? 'bg-orange-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {index + 1}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {step.instruction}
                            </p>
                            {step.note && (
                              <p className="text-xs text-slate-500 mt-0.5">{step.note}</p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                          {step.distance} m
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>

        {/* Right Side Control Column */}
        <div className="xl:col-span-4 space-y-6">
          {/* Route Planner Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Route Planner
              </h2>
              <button
                type="button"
                onClick={handleSwap}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Swap
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="route-origin"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Origin
                </label>
                <select
                  id="route-origin"
                  value={routeState.fromId}
                  onChange={(e) => {
                    setGuidedStep(null);
                    onChangeRouteState({ ...routeState, fromId: e.target.value });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {BUILDINGS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="route-destination"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Destination
                </label>
                <select
                  id="route-destination"
                  value={routeState.toId}
                  onChange={(e) => {
                    setGuidedStep(null);
                    onChangeRouteState({ ...routeState, toId: e.target.value });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {BUILDINGS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Routing Mode Segmented Control */}
            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                Path Priority
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {[
                  { id: 'fastest', label: 'Fastest', icon: Zap },
                  { id: 'accessible', label: 'Step-Free', icon: ShieldCheck },
                  { id: 'sheltered', label: 'Sheltered', icon: Umbrella },
                ].map((modeOption) => {
                  const ModeIcon = modeOption.icon;
                  const active = routeState.mode === modeOption.id;
                  return (
                    <button
                      key={modeOption.id}
                      type="button"
                      onClick={() => {
                        setGuidedStep(null);
                        onChangeRouteState({ ...routeState, mode: modeOption.id });
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ModeIcon className="h-3.5 w-3.5" />
                      {modeOption.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Route Summary Metrics */}
            {computedRoute.found ? (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="py-1">
                    <p className="text-[11px] text-slate-500">Walk Time</p>
                    <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {computedRoute.estimatedMinutes} min
                    </p>
                  </div>
                  <div className="py-1 border-x border-slate-200">
                    <p className="text-[11px] text-slate-500">Distance</p>
                    <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {computedRoute.totalDistance} m
                    </p>
                  </div>
                  <div className="py-1">
                    <p className="text-[11px] text-slate-500">Covered</p>
                    <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {computedRoute.coveredRatio}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <span>
                    {computedRoute.isStepFree
                      ? 'Verified step-free accessible path'
                      : 'Includes outdoor stairs'}
                  </span>
                  {!computedRoute.sameBuilding && (
                    <button
                      type="button"
                      onClick={handleSaveCurrentRoute}
                      className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Save Route
                    </button>
                  )}
                </div>
                {saveToast && (
                  <p className="text-xs font-medium text-emerald-700">{saveToast}</p>
                )}
              </div>
            ) : (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                {computedRoute.reason}
              </div>
            )}

            {/* Saved Frequent Routes */}
            {savedRoutes.length > 0 && (
              <div className="pt-3 border-t border-slate-200">
                <p className="text-xs font-medium text-slate-600 mb-2">Saved Routes</p>
                <div className="space-y-1.5">
                  {savedRoutes.map((sr) => (
                    <div
                      key={sr.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setGuidedStep(null);
                          onChangeRouteState({
                            fromId: sr.fromId,
                            toId: sr.toId,
                            mode: sr.mode,
                          });
                        }}
                        className="flex-1 text-left font-medium text-slate-800 truncate cursor-pointer"
                      >
                        {sr.label}{' '}
                        <span className="text-slate-400 font-normal">· {sr.mode}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedRoute(sr.id)}
                        aria-label={`Remove saved route ${sr.label}`}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Selected Building Inspector */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <BuildingVisual building={selectedBuilding} className="h-40" />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {selectedBuilding.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedBuilding.category} · {selectedBuilding.hours}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(selectedBuilding.id)}
                  aria-label={isFav ? 'Remove building from favorites' : 'Save building to favorites'}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    isFav
                      ? 'border-amber-300 bg-amber-50 text-amber-600'
                      : 'border-slate-200 text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Star className={`h-4 w-4 ${isFav ? 'fill-amber-500' : ''}`} />
                </button>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedBuilding.description}
              </p>

              {/* Status & Simulated Crowd Row */}
              <div className="flex items-center justify-between border-y border-slate-200 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {isOpenNow ? (
                    <span className="text-emerald-700">Open Now</span>
                  ) : (
                    <span className="text-red-700">Closed at Selected Hour</span>
                  )}
                </span>
                <span className="font-mono text-slate-700 tabular-nums">
                  {occupancy.label} · {occupancy.percentage}% full
                </span>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 mb-1">Key Facilities</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedBuilding.amenities.join(' · ')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setGuidedStep(null);
                    onChangeRouteState({ ...routeState, fromId: selectedBuilding.id });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Footprints className="h-3.5 w-3.5" />
                  Set Origin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuidedStep(null);
                    onChangeRouteState({ ...routeState, toId: selectedBuilding.id });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Route Here
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
