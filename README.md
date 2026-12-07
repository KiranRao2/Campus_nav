# Smart Campus Navigator

An interactive, frontend-only React.js web application for university campus wayfinding, shortest-path pedestrian routing, class commute analysis, live shuttle tracking, and simulated AI campus guidance.

## Features

- **Interactive Campus Map & Dijkstra Pathfinding**: Pan/zoom cartographic map of Northbridge University with 14 buildings, category filtering, shuttle loop overlays, and three routing modes (**Fastest**, **Step-Free Accessible**, and **Weather-Sheltered**). Includes interactive step-by-step guided walk highlighting.
- **Building Directory & Custom Pins**: Searchable, filterable, and sortable campus building directory with room indexes, amenities, live simulated occupancy levels, favorites, and full CRUD management for personal custom campus pins persisted in `localStorage`.
- **Class Schedule & Commute Analyzer**: Manage weekly classes (Add, Edit, Delete, Restore Sample Week) with rule-based transition analysis that computes exact walking times between consecutive classes, flags tight transfers, and recommends shuttle connections.
- **Simulated AI Campus Assistant**: Interactive natural-language query parser and time-of-day occupancy predictor built with deterministic JavaScript rules (explicitly demonstrated as a client-side simulation with no external API keys required).
- **Shuttle Tracker & Accessibility Barrier Manager**: Live-simulated shuttle arrival countdowns for the Blue Express and North Science & Arts loops, plus a barrier report manager that dynamically reroutes Step-Free paths around obstructed walkways.

## Local Execution in Visual Studio Code

```bash
# Install dependencies
npm install

# Start the React development server
npm run dev
```

To build the production bundle:

```bash
npm run build
```

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
├── vite.config.ts
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── index.css
    ├── components/
    │   ├── BuildingVisual.jsx
    │   ├── InteractiveCampusMap.jsx
    │   └── Layout.jsx
    ├── data/
    │   └── campusData.js
    ├── pages/
    │   ├── AssistantPage.jsx
    │   ├── DirectoryPage.jsx
    │   ├── MapExplorerPage.jsx
    │   ├── PlannerPage.jsx
    │   └── TransitPage.jsx
    └── utils/
        ├── pathfinding.js
        ├── smartAssistant.js
        └── storage.js
```
