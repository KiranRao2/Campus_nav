import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  MapPin,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DEFAULT_BARRIERS, GRAPH_EDGES, SHUTTLE_ROUTES } from '../data/campusData';

export default function TransitPage({
  activeBarriers,
  onSaveBarriers,
  onNavigateToBuilding,
}) {
  const navigate = useNavigate();
  const [tickerSeconds, setTickerSeconds] = useState(0);
  const [tickerPaused, setTickerPaused] = useState(false);

  // Accessibility Barrier Report Form State
  const [locationText, setLocationText] = useState('');
  const [edgeId, setEdgeId] = useState('e8');
  const [barrierType, setBarrierType] = useState('Construction');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  useEffect(() => {
    if (tickerPaused) return undefined;
    const timer = window.setInterval(() => {
      setTickerSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tickerPaused]);

  const elapsedMinutes = Math.floor(tickerSeconds / 60);

  const handleSubmitBarrier = (e) => {
    e.preventDefault();
    const selectedEdge = GRAPH_EDGES.find((edge) => edge.id === edgeId);
    const resolvedLocation = locationText.trim() || selectedEdge?.label || 'Campus Walkway';

    if (!description.trim()) {
      setFormError('Describe the accessibility barrier or detour note.');
      return;
    }
    setFormError('');

    const newReport = {
      id: `bar_${Date.now()}`,
      location: resolvedLocation,
      edgeId,
      type: barrierType,
      severity: 'Step-Free Detour',
      description: description.trim(),
      active: true,
      reportedAt: 'Just now',
    };

    onSaveBarriers([newReport, ...activeBarriers]);
    setLocationText('');
    setDescription('');
    setFormNotice('Barrier alert added. Step-Free routing will now detour around this walkway.');
    window.setTimeout(() => setFormNotice(''), 3000);
  };

  const handleToggleBarrier = (id) => {
    onSaveBarriers(
      activeBarriers.map((b) =>
        b.id === id
          ? {
              ...b,
              active: !b.active,
              severity: !b.active ? 'Step-Free Detour' : 'Clear',
            }
          : b
      )
    );
  };

  const handleDeleteBarrier = (id) => {
    onSaveBarriers(activeBarriers.filter((b) => b.id !== id));
  };

  return (
    <div className="space-y-8">
      {/* Live-Simulated Campus Shuttle Tracker */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Campus Shuttle Loops
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulated arrival countdowns and step-free boarding capacity across university transit lines.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTickerPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {tickerPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {tickerPaused ? 'Resume Simulation' : 'Pause Countdown'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {SHUTTLE_ROUTES.map((shuttle) => (
            <article
              key={shuttle.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: shuttle.color }}
                  >
                    <Bus className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {shuttle.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Every {shuttle.frequencyMinutes} min · {shuttle.operatingHours} · {shuttle.bikeRacks} bike racks
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
                  Low-Floor Accessible
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {shuttle.stops.map((stop, idx) => {
                  const rawEta =
                    (shuttle.frequencyMinutes -
                      ((elapsedMinutes - stop.offsetMin + shuttle.frequencyMinutes * 5) %
                        shuttle.frequencyMinutes)) %
                    shuttle.frequencyMinutes;
                  const etaDisplay = rawEta === 0 ? 'Arriving' : `${rawEta} min`;

                  return (
                    <div
                      key={`${shuttle.id}_${stop.buildingId}_${idx}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs text-slate-400 tabular-nums w-5">
                          0{idx + 1}
                        </span>
                        <span className="font-medium text-slate-800 truncate">
                          {stop.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            rawEta <= 1
                              ? 'font-semibold text-blue-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {etaDisplay}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateToBuilding(stop.buildingId);
                            navigate('/');
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <MapPin className="h-3 w-3 text-blue-700" />
                          Stop
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Accessibility Barrier Reporter & Step-Free Detour Engine */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Accessibility Checkpoints &amp; Barrier Reports
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active barrier notices dynamically update the Campus Map’s Step-Free router to avoid obstructed paths.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSaveBarriers(DEFAULT_BARRIERS)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5">
          {/* Submit Barrier Form */}
          <form onSubmit={handleSubmitBarrier} className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Report Temporary Walkway Barrier
            </h3>

            <div>
              <label htmlFor="barrier-edge" className="block text-xs font-medium text-slate-600 mb-1">
                Affected Campus Walkway
              </label>
              <select
                id="barrier-edge"
                value={edgeId}
                onChange={(e) => setEdgeId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {GRAPH_EDGES.filter((edge) => edge.accessible).map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.label} ({edge.distance} m)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="barrier-type" className="block text-xs font-medium text-slate-600 mb-1">
                  Condition Type
                </label>
                <select
                  id="barrier-type"
                  value={barrierType}
                  onChange={(e) => setBarrierType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Construction">Construction</option>
                  <option value="Elevator Outage">Elevator Outage</option>
                  <option value="Surface Repair">Surface Repair</option>
                  <option value="Event Crowd">Event Crowd</option>
                </select>
              </div>

              <div>
                <label htmlFor="barrier-loc" className="block text-xs font-medium text-slate-600 mb-1">
                  Landmark Label (Optional)
                </label>
                <input
                  id="barrier-loc"
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. East Ramp Gate"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="barrier-desc" className="block text-xs font-medium text-slate-600 mb-1">
                Detour Details
              </label>
              <textarea
                id="barrier-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain obstruction or alternate accessible entrance..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}
            {formNotice && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {formNotice}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Submit Accessibility Alert
            </button>
          </form>

          {/* Active & Cleared Barrier List */}
          <div className="lg:col-span-7 space-y-3">
            {activeBarriers.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-8 text-center">
                <ShieldCheck className="h-6 w-6 text-emerald-600 mb-2" />
                <p className="text-sm font-medium text-slate-800">All Campus Paths Clear</p>
                <p className="text-xs text-slate-500 mt-1">
                  No active step-free detours reported.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {activeBarriers.map((barrier) => (
                  <div
                    key={barrier.id}
                    className="flex flex-wrap items-start justify-between gap-4 p-4"
                  >
                    <div className="space-y-1 max-w-lg">
                      <div className="flex items-center gap-2 text-xs">
                        {barrier.active ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Active Detour
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Cleared
                          </span>
                        )}
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-500">{barrier.type}</span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-500">{barrier.reportedAt}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        {barrier.location}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {barrier.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleBarrier(barrier.id)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {barrier.active ? 'Mark Clear' : 'Re-activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBarrier(barrier.id)}
                        aria-label={`Delete barrier ${barrier.location}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
