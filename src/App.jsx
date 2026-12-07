import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import MapExplorerPage from './pages/MapExplorerPage';
import DirectoryPage from './pages/DirectoryPage';
import PlannerPage from './pages/PlannerPage';
import AssistantPage from './pages/AssistantPage';
import TransitPage from './pages/TransitPage';
import {
  loadBarriers,
  loadCustomPlaces,
  loadFavorites,
  loadPreferences,
  loadSavedRoutes,
  loadSchedule,
  saveBarriers,
  saveCustomPlaces,
  saveFavorites,
  savePreferences,
  saveSavedRoutes,
  saveSchedule,
} from './utils/storage';

export default function App() {
  const [preferences, setPreferences] = useState(() => loadPreferences());
  const [favoriteIds, setFavoriteIds] = useState(() => loadFavorites());
  const [customPlaces, setCustomPlaces] = useState(() => loadCustomPlaces());
  const [schedule, setSchedule] = useState(() => loadSchedule());
  const [barriers, setBarriers] = useState(() => loadBarriers());
  const [savedRoutes, setSavedRoutes] = useState(() => loadSavedRoutes());

  const [routeState, setRouteState] = useState({
    fromId: 'transit_hub',
    toId: 'turing',
    mode: 'fastest',
  });

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  const handleToggleFavorite = (buildingId) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(buildingId)
        ? prev.filter((id) => id !== buildingId)
        : [...prev, buildingId];
      saveFavorites(next);
      return next;
    });
  };

  const handleSaveCustomPlaces = (nextPlaces) => {
    setCustomPlaces(nextPlaces);
    saveCustomPlaces(nextPlaces);
  };

  const handleSaveSchedule = (nextSchedule) => {
    setSchedule(nextSchedule);
    saveSchedule(nextSchedule);
  };

  const handleSaveBarriers = (nextBarriers) => {
    setBarriers(nextBarriers);
    saveBarriers(nextBarriers);
  };

  const handleSaveRoute = (newRoute) => {
    setSavedRoutes((prev) => {
      const next = [newRoute, ...prev];
      saveSavedRoutes(next);
      return next;
    });
  };

  const handleDeleteSavedRoute = (id) => {
    setSavedRoutes((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveSavedRoutes(next);
      return next;
    });
  };

  const handleNavigateToBuilding = (buildingId) => {
    setRouteState((prev) => ({
      ...prev,
      toId: buildingId,
    }));
  };

  const activeBarrierCount = barriers.filter((b) => b.active).length;

  return (
    <HashRouter>
      <Layout
        preferences={preferences}
        onUpdatePreferences={setPreferences}
        activeBarrierCount={activeBarrierCount}
      >
        <Routes>
          <Route
            path="/"
            element={
              <MapExplorerPage
                routeState={routeState}
                onChangeRouteState={setRouteState}
                preferences={preferences}
                activeBarriers={barriers}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                savedRoutes={savedRoutes}
                onSaveRoute={handleSaveRoute}
                onDeleteSavedRoute={handleDeleteSavedRoute}
              />
            }
          />
          <Route
            path="/directory"
            element={
              <DirectoryPage
                preferences={preferences}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                customPlaces={customPlaces}
                onSaveCustomPlaces={handleSaveCustomPlaces}
                onNavigateToBuilding={handleNavigateToBuilding}
              />
            }
          />
          <Route
            path="/planner"
            element={
              <PlannerPage
                schedule={schedule}
                onSaveSchedule={handleSaveSchedule}
                preferences={preferences}
                activeBarriers={barriers}
                onPreviewTransitionRoute={setRouteState}
              />
            }
          />
          <Route
            path="/assistant"
            element={
              <AssistantPage
                preferences={preferences}
                activeBarriers={barriers}
                onApplySuggestedRoute={setRouteState}
              />
            }
          />
          <Route
            path="/transit"
            element={
              <TransitPage
                activeBarriers={barriers}
                onSaveBarriers={handleSaveBarriers}
                onNavigateToBuilding={handleNavigateToBuilding}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}
