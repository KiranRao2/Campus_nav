import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, MapPin, Send, Sparkles } from 'lucide-react';
import { BUILDINGS, PACE_OPTIONS } from '../data/campusData';
import {
  formatHour,
  predictBuildingOccupancy,
  processCampusQuery,
} from '../utils/smartAssistant';

const SAMPLE_PROMPTS = [
  'Find a quiet study spot with power outlets open now',
  'Accessible step-free route from Central Station to Turing Hall',
  'Where can I grab lunch or espresso nearby?',
  'Rainy day covered route from Founders Library to Maxwell Hall',
  'Which campus shuttle goes to the Athletic Pavilion?',
];

export default function AssistantPage({
  preferences,
  activeBarriers,
  onApplySuggestedRoute,
}) {
  const navigate = useNavigate();
  const [queryInput, setQueryInput] = useState('');
  const [originId, setOriginId] = useState(preferences.defaultOriginId || 'transit_hub');
  const [isProcessing, setIsProcessing] = useState(false);

  const paceSpeed = PACE_OPTIONS[preferences.pace]?.metersPerMin || 82;

  const [history, setHistory] = useState(() => [
    {
      id: 'init_1',
      prompt: 'Find a quiet study spot with power outlets open now',
      response: processCampusQuery('Find a quiet study spot with power outlets open now', {
        currentHour: preferences.simulatedHour,
        paceMetersPerMin: paceSpeed,
        activeBarriers,
        originId: preferences.defaultOriginId || 'transit_hub',
      }),
    },
  ]);

  const occupancyBoard = useMemo(() => {
    return BUILDINGS.filter((b) => b.studyFriendly || b.diningAvailable)
      .map((b) => ({
        building: b,
        occupancy: predictBuildingOccupancy(b, preferences.simulatedHour),
      }))
      .sort((a, b) => a.occupancy.percentage - b.occupancy.percentage);
  }, [preferences.simulatedHour]);

  const submitQuery = (textToRun) => {
    const trimmed = textToRun.trim();
    if (!trimmed || isProcessing) return;

    setIsProcessing(true);
    setQueryInput('');

    window.setTimeout(() => {
      const result = processCampusQuery(trimmed, {
        currentHour: preferences.simulatedHour,
        paceMetersPerMin: paceSpeed,
        activeBarriers,
        originId,
      });

      setHistory((prev) => [
        { id: `q_${Date.now()}`, prompt: trimmed, response: result },
        ...prev,
      ]);
      setIsProcessing(false);
    }, 320);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitQuery(queryInput);
  };

  const handlePlotRoute = (suggested) => {
    onApplySuggestedRoute(suggested);
    navigate('/');
  };

  return (
    <div className="space-y-6">
      {/* Clear Simulated AI Disclosure Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-700" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Smart Campus Assistant
            </h2>
            <span className="text-xs text-slate-500">
              · Simulated Rule-Based AI Demonstration
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            This assistant demonstrates local intent parsing, occupancy curve prediction, and graph pathfinding using JavaScript rules and campus datasets—no external AI API keys required.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="assistant-origin" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Starting Near
          </label>
          <select
            id="assistant-origin"
            value={originId}
            onChange={(e) => setOriginId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {BUILDINGS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.shortName}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Query Workspace */}
        <div className="xl:col-span-8 space-y-5">
          <form
            onSubmit={handleFormSubmit}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
          >
            <label htmlFor="campus-ai-input" className="block text-sm font-semibold text-slate-900">
              Ask about routes, accessibility, dining, shuttles, or study spaces
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="campus-ai-input"
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="e.g. Accessible route from Central Station to Turing Hall..."
                className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isProcessing || !queryInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Ask Guide
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Try a sample prompt:</p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => submitQuery(sample)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors text-left cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Response Feed */}
          <div className="space-y-4">
            {history.map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <p className="text-sm font-medium text-slate-700">
                    “{entry.prompt}”
                  </p>
                  <span className="text-xs font-medium text-blue-700">
                    {entry.response.intentTag}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {entry.response.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    {entry.response.summary}
                  </p>
                </div>

                {entry.response.recommendations?.length > 0 && (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {entry.response.recommendations.map((rec) => (
                      <div
                        key={rec.building.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">
                            {rec.building.name}{' '}
                            <span className="font-mono text-xs font-normal text-slate-500">
                              ({rec.building.code})
                            </span>
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">{rec.reason}</p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs text-slate-600 tabular-nums">
                            {rec.occupancy.percentage > 0
                              ? `${rec.occupancy.label} · ${rec.occupancy.percentage}%`
                              : 'Closed'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handlePlotRoute({
                                fromId: originId,
                                toId: rec.building.id,
                                mode: 'fastest',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            Route
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {entry.response.suggestedRoute && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handlePlotRoute(entry.response.suggestedRoute)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                    >
                      Plot Recommended Route on Map
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>

        {/* Right: Simulated Crowd & Study Predictor Table */}
        <aside className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Live Occupancy Predictor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulated seat density at {formatHour(preferences.simulatedHour)} (adjust Campus Clock in sidebar).
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-medium">Location</th>
                  <th className="py-2 font-medium text-right">Status</th>
                  <th className="py-2 font-medium text-right">Load</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {occupancyBoard.map(({ building, occupancy }) => (
                  <tr key={building.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2">
                      <button
                        type="button"
                        onClick={() =>
                          handlePlotRoute({
                            fromId: originId,
                            toId: building.id,
                            mode: 'fastest',
                          })
                        }
                        className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                      >
                        {building.shortName}
                      </button>
                      <div className="text-[11px] text-slate-500">{building.zone}</div>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <span
                        className={
                          occupancy.label === 'Quiet'
                            ? 'font-medium text-emerald-700'
                            : occupancy.label === 'Moderate'
                            ? 'font-medium text-amber-700'
                            : occupancy.label === 'Busy'
                            ? 'font-medium text-red-700'
                            : 'text-slate-400'
                        }
                      >
                        {occupancy.label}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono text-slate-700 tabular-nums">
                      {occupancy.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </aside>
      </div>
    </div>
  );
}
