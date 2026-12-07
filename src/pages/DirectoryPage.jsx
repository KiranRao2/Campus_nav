import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import BuildingVisual from '../components/BuildingVisual';
import { BUILDING_CATEGORIES, BUILDINGS } from '../data/campusData';
import { isBuildingOpenAtHour } from '../utils/pathfinding';
import { predictBuildingOccupancy } from '../utils/smartAssistant';

export default function DirectoryPage({
  preferences,
  favoriteIds,
  onToggleFavorite,
  customPlaces,
  onSaveCustomPlaces,
  onNavigateToBuilding,
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('name');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [inspectingBuilding, setInspectingBuilding] = useState(null);

  // Custom Place Form State (Add / Edit)
  const [editingPinId, setEditingPinId] = useState(null);
  const [pinLabel, setPinLabel] = useState('');
  const [pinBuildingId, setPinBuildingId] = useState('library');
  const [pinCategory, setPinCategory] = useState('Study Spot');
  const [pinNote, setPinNote] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');

  const filteredBuildings = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return BUILDINGS.filter((b) => {
      if (selectedCategory !== 'All' && b.category !== selectedCategory) return false;
      if (favoritesOnly && !favoriteIds.includes(b.id)) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.zone.toLowerCase().includes(q) ||
        b.amenities.some((a) => a.toLowerCase().includes(q)) ||
        b.rooms.some((r) => r.toLowerCase().includes(q))
      );
    }).sort((a, b) => {
      if (sortBy === 'quietest') {
        const occA = predictBuildingOccupancy(a, preferences.simulatedHour).percentage;
        const occB = predictBuildingOccupancy(b, preferences.simulatedHour).percentage;
        return occA - occB;
      }
      if (sortBy === 'open') {
        const openA = isBuildingOpenAtHour(a, preferences.simulatedHour) ? 0 : 1;
        const openB = isBuildingOpenAtHour(b, preferences.simulatedHour) ? 0 : 1;
        return openA - openB || a.name.localeCompare(b.name);
      }
      if (sortBy === 'amenities') {
        return b.amenities.length - a.amenities.length;
      }
      return a.name.localeCompare(b.name);
    });
  }, [searchQuery, selectedCategory, sortBy, favoritesOnly, favoriteIds, preferences.simulatedHour]);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (!pinLabel.trim()) {
      setPinError('Enter a name for your custom campus pin.');
      return;
    }
    setPinError('');

    if (editingPinId) {
      const updated = customPlaces.map((p) =>
        p.id === editingPinId
          ? {
              ...p,
              label: pinLabel.trim(),
              buildingId: pinBuildingId,
              category: pinCategory,
              note: pinNote.trim(),
            }
          : p
      );
      onSaveCustomPlaces(updated);
      setPinSuccess('Saved pin updated.');
    } else {
      const newPin = {
        id: `cp_${Date.now()}`,
        label: pinLabel.trim(),
        buildingId: pinBuildingId,
        category: pinCategory,
        note: pinNote.trim(),
      };
      onSaveCustomPlaces([newPin, ...customPlaces]);
      setPinSuccess('Custom pin added to your campus list.');
    }

    setEditingPinId(null);
    setPinLabel('');
    setPinNote('');
    window.setTimeout(() => setPinSuccess(''), 2500);
  };

  const handleEditPin = (pin) => {
    setEditingPinId(pin.id);
    setPinLabel(pin.label);
    setPinBuildingId(pin.buildingId);
    setPinCategory(pin.category);
    setPinNote(pin.note || '');
    setPinError('');
  };

  const handleDeletePin = (id) => {
    onSaveCustomPlaces(customPlaces.filter((p) => p.id !== id));
    if (editingPinId === id) {
      setEditingPinId(null);
      setPinLabel('');
      setPinNote('');
    }
  };

  const handleRouteAndOpenMap = (buildingId) => {
    onNavigateToBuilding(buildingId);
    navigate('/');
  };

  return (
    <div className="space-y-8">
      {/* Search, Filter & Sort Controls */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buildings, room numbers (e.g. TUR-304), labs, or espresso..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 bg-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <select
                aria-label="Sort buildings"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="name">Sort: Name (A–Z)</option>
                <option value="quietest">Sort: Least Crowded</option>
                <option value="open">Sort: Open Now First</option>
                <option value="amenities">Sort: Most Amenities</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setFavoritesOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                favoritesOnly
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-amber-500 text-amber-500' : ''}`} />
              Starred ({favoriteIds.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {BUILDING_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      {/* Building Cards Grid */}
      {filteredBuildings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="font-display text-base font-semibold text-slate-900">
            No matching campus buildings found
          </p>
          <p className="text-sm text-slate-500">
            Try clearing your search filter or switching off the Starred filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setFavoritesOnly(false);
            }}
            className="inline-flex items-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredBuildings.map((building) => {
            const occupancy = predictBuildingOccupancy(building, preferences.simulatedHour);
            const isOpen = isBuildingOpenAtHour(building, preferences.simulatedHour);
            const isFav = favoriteIds.includes(building.id);

            return (
              <article
                key={building.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <BuildingVisual building={building} className="h-44" />

                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-semibold text-slate-900 leading-snug">
                          {building.name}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {building.category} · {building.hours}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(building.id)}
                        aria-label={isFav ? `Unstar ${building.name}` : `Star ${building.name}`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          isFav
                            ? 'border-amber-300 bg-amber-50 text-amber-600'
                            : 'border-slate-200 text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${isFav ? 'fill-amber-500' : ''}`} />
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {building.description}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className={isOpen ? 'font-medium text-emerald-700' : 'font-medium text-red-700'}>
                        {isOpen ? 'Open Now' : 'Closed'}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {occupancy.label} ({occupancy.percentage}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setInspectingBuilding(building)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Rooms & Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRouteAndOpenMap(building.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Navigate
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Personal Custom Campus Pins (Add / Edit / Delete CRUD) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              My Custom Campus Pins
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Save personal spots such as bike racks, lockers, or quiet corners (stored locally in your browser).
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            {customPlaces.length} saved
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5">
          {/* Add/Edit Pin Form */}
          <form onSubmit={handlePinSubmit} className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingPinId ? 'Edit Saved Pin' : 'Add New Pin'}
            </h3>

            <div>
              <label htmlFor="pin-label" className="block text-xs font-medium text-slate-600 mb-1">
                Pin Name
              </label>
              <input
                id="pin-label"
                type="text"
                value={pinLabel}
                onChange={(e) => setPinLabel(e.target.value)}
                placeholder="e.g. Locker #42 or Quiet Window Desk"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pin-building" className="block text-xs font-medium text-slate-600 mb-1">
                  Nearest Building
                </label>
                <select
                  id="pin-building"
                  value={pinBuildingId}
                  onChange={(e) => setPinBuildingId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {BUILDINGS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pin-category" className="block text-xs font-medium text-slate-600 mb-1">
                  Label Type
                </label>
                <select
                  id="pin-category"
                  value={pinCategory}
                  onChange={(e) => setPinCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Study Spot">Study Spot</option>
                  <option value="Bike & Gear">Bike &amp; Gear</option>
                  <option value="Meeting Point">Meeting Point</option>
                  <option value="Lab & Locker">Lab &amp; Locker</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pin-note" className="block text-xs font-medium text-slate-600 mb-1">
                Wayfinding Note
              </label>
              <input
                id="pin-note"
                type="text"
                value={pinNote}
                onChange={(e) => setPinNote(e.target.value)}
                placeholder="Floor, door entrance, or landmark note..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {pinError && <p className="text-xs text-red-600 font-medium">{pinError}</p>}
            {pinSuccess && (
              <p className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {pinSuccess}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {editingPinId ? 'Update Pin' : 'Save Pin'}
              </button>
              {editingPinId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPinId(null);
                    setPinLabel('');
                    setPinNote('');
                    setPinError('');
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Saved Pins List */}
          <div className="lg:col-span-7">
            {customPlaces.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">No custom pins saved yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Add your locker, bike rack, or favorite desk using the form.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {customPlaces.map((pin) => {
                  const linked = BUILDINGS.find((b) => b.id === pin.buildingId);
                  return (
                    <div
                      key={pin.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {pin.label}
                          </span>
                          <span className="text-xs text-slate-500">
                            · {pin.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {linked ? linked.name : 'Campus'} {pin.note ? `— ${pin.note}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRouteAndOpenMap(pin.buildingId)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          Route
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditPin(pin)}
                          aria-label={`Edit ${pin.label}`}
                          className="p-1.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePin(pin.id)}
                          aria-label={`Delete ${pin.label}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Building Details Modal */}
      {inspectingBuilding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="relative w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setInspectingBuilding(null)}
              aria-label="Close building details"
              className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950/60 text-white hover:bg-slate-950/80 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <BuildingVisual building={inspectingBuilding} className="h-48" />

            <div className="p-6 space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {inspectingBuilding.name}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {inspectingBuilding.code} · {inspectingBuilding.zone} · Hours {inspectingBuilding.hours}
                </p>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {inspectingBuilding.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                    Key Rooms & Wings
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {inspectingBuilding.rooms.map((room) => (
                      <li key={room}>{room}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                    Amenities & Accessibility
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {inspectingBuilding.amenities.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setInspectingBuilding(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = inspectingBuilding.id;
                    setInspectingBuilding(null);
                    handleRouteAndOpenMap(id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Navigate to Building
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
