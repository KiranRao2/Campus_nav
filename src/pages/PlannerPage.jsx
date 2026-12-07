import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bus,
  CheckCircle2,
  Clock,
  Coffee,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { BUILDINGS, DEFAULT_SCHEDULE, PACE_OPTIONS } from '../data/campusData';
import { analyzeScheduleTransitions, timeToMinutes } from '../utils/smartAssistant';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function PlannerPage({
  schedule,
  onSaveSchedule,
  preferences,
  activeBarriers,
  onPreviewTransitionRoute,
}) {
  const navigate = useNavigate();
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [editingId, setEditingId] = useState(null);

  // Class Form State
  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('Monday');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:15');
  const [buildingId, setBuildingId] = useState('turing');
  const [room, setRoom] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const paceSpeed = PACE_OPTIONS[preferences.pace]?.metersPerMin || 82;

  const analysis = useMemo(() => {
    return analyzeScheduleTransitions(schedule, selectedDay, paceSpeed, activeBarriers);
  }, [schedule, selectedDay, paceSpeed, activeBarriers]);

  const handleSubmitClass = (e) => {
    e.preventDefault();
    if (!courseCode.trim() || !title.trim()) {
      setFormError('Enter both a course code and class title.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setFormError('End time must be later than start time.');
      return;
    }
    setFormError('');

    const payload = {
      id: editingId || `cls_${Date.now()}`,
      courseCode: courseCode.trim().toUpperCase(),
      title: title.trim(),
      day,
      startTime,
      endTime,
      buildingId,
      room: room.trim() || 'Main Room',
    };

    if (editingId) {
      onSaveSchedule(schedule.map((item) => (item.id === editingId ? payload : item)));
      setFormSuccess('Class updated and commute timings recalculated.');
    } else {
      onSaveSchedule([...schedule, payload]);
      setFormSuccess('Class added to schedule.');
    }

    setSelectedDay(day);
    setEditingId(null);
    setCourseCode('');
    setTitle('');
    setRoom('');
    window.setTimeout(() => setFormSuccess(''), 2500);
  };

  const handleEditClass = (cls) => {
    setEditingId(cls.id);
    setCourseCode(cls.courseCode);
    setTitle(cls.title);
    setDay(cls.day);
    setStartTime(cls.startTime);
    setEndTime(cls.endTime);
    setBuildingId(cls.buildingId);
    setRoom(cls.room);
    setFormError('');
  };

  const handleDeleteClass = (id) => {
    onSaveSchedule(schedule.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setCourseCode('');
      setTitle('');
      setRoom('');
    }
  };

  const handlePreviewWalk = (fromId, toId) => {
    onPreviewTransitionRoute({ fromId, toId, mode: 'fastest' });
    navigate('/');
  };

  return (
    <div className="space-y-6">
      {/* Day Selector & Reset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
          {DAYS.map((d) => {
            const count = schedule.filter((s) => s.day === d).length;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setSelectedDay(d);
                  setDay(d);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDay === d
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {d} <span className="font-mono opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSaveSchedule(DEFAULT_SCHEDULE)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restore Sample Week
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Day Schedule & Smart Commute Analyzer */}
        <div className="xl:col-span-8 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {selectedDay} Class Timetable
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rule-based commute analyzer calculates shortest walking routes between back-to-back buildings.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-600 tabular-nums">
                {analysis.dayClasses.length} classes scheduled
              </span>
            </div>

            {analysis.dayClasses.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  No classes scheduled for {selectedDay}
                </p>
                <p className="text-xs text-slate-500">
                  Use the Add Class form on the right to schedule courses and inspect walk transitions.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {analysis.dayClasses.map((cls, idx) => {
                  const building = BUILDINGS.find((b) => b.id === cls.buildingId);
                  const transitionAfter = analysis.transitions[idx];

                  return (
                    <div key={cls.id} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-blue-700">
                              {cls.courseCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {cls.startTime} – {cls.endTime}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-semibold text-slate-900">
                            {cls.title}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {building?.name || 'Campus'} · Room {cls.room}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditClass(cls)}
                            aria-label={`Edit ${cls.courseCode}`}
                            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClass(cls.id)}
                            aria-label={`Delete ${cls.courseCode}`}
                            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Transition Insight Row */}
                      {transitionAfter && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs">
                          <div className="flex items-start gap-2.5 max-w-xl">
                            {transitionAfter.status === 'Tight' ||
                            transitionAfter.status === 'Overlap' ? (
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            ) : transitionAfter.status === 'Break Opportunity' ? (
                              <Coffee className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <p className="font-medium text-slate-900">
                                {transitionAfter.status}: {transitionAfter.gapMinutes} min gap{' '}
                                <span className="font-mono text-slate-600 tabular-nums">
                                  ({transitionAfter.walkMinutes} min walk · {transitionAfter.distanceMeters} m)
                                </span>
                              </p>
                              <p className="text-slate-600 mt-0.5">
                                {transitionAfter.recommendation}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {transitionAfter.connectingShuttle && (
                              <span className="inline-flex items-center gap-1 text-blue-800 font-medium">
                                <Bus className="h-3.5 w-3.5" />
                                {transitionAfter.connectingShuttle}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handlePreviewWalk(
                                  transitionAfter.fromClass.buildingId,
                                  transitionAfter.toClass.buildingId
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
                            >
                              <MapPin className="h-3.5 w-3.5 text-blue-700" />
                              Map Walk
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Add / Edit Class Form */}
        <section className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
            {editingId ? 'Edit Scheduled Class' : 'Add Class to Schedule'}
          </h2>

          <form onSubmit={handleSubmitClass} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cls-code" className="block text-xs font-medium text-slate-600 mb-1">
                  Course Code
                </label>
                <input
                  id="cls-code"
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="CS 310"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cls-day" className="block text-xs font-medium text-slate-600 mb-1">
                  Day
                </label>
                <select
                  id="cls-day"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cls-title" className="block text-xs font-medium text-slate-600 mb-1">
                Course Title
              </label>
              <input
                id="cls-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Operating Systems"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cls-start" className="block text-xs font-medium text-slate-600 mb-1">
                  Start Time
                </label>
                <input
                  id="cls-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cls-end" className="block text-xs font-medium text-slate-600 mb-1">
                  End Time
                </label>
                <input
                  id="cls-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cls-building" className="block text-xs font-medium text-slate-600 mb-1">
                Campus Building
              </label>
              <select
                id="cls-building"
                value={buildingId}
                onChange={(e) => setBuildingId(e.target.value)}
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
              <label htmlFor="cls-room" className="block text-xs font-medium text-slate-600 mb-1">
                Room Number
              </label>
              <input
                id="cls-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="TUR-214"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}
            {formSuccess && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {formSuccess}
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {editingId ? 'Save Changes' : 'Add Class'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setCourseCode('');
                    setTitle('');
                    setRoom('');
                    setFormError('');
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-500 flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>
              Using {PACE_OPTIONS[preferences.pace]?.label} ({paceSpeed} m/min) for transition estimates.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
