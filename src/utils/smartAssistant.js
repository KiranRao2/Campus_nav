import { BUILDINGS, SHUTTLE_ROUTES } from '../data/campusData';
import { findShortestPath, isBuildingOpenAtHour } from './pathfinding';

/**
 * Simulated Rule-Based Campus Crowd Predictor.
 * Estimates building occupancy using time-of-day curves by building category.
 */
export function predictBuildingOccupancy(building, hour = 11) {
  if (!isBuildingOpenAtHour(building, hour)) {
    return { percentage: 0, label: 'Closed', seatsEstimate: 'Opens at ' + building.hours.split('–')[0].trim() };
  }

  let modifier = 0;

  if (building.category === 'Library & Study') {
    if (hour >= 10 && hour <= 16) modifier = 22;
    else if (hour >= 18 && hour <= 22) modifier = 18;
    else modifier = -24;
  } else if (building.category === 'Dining & Commons') {
    if (hour >= 11.5 && hour <= 13.5) modifier = 28;
    else if (hour >= 17.5 && hour <= 19.5) modifier = 20;
    else modifier = -22;
  } else if (building.category === 'Recreation') {
    if (hour >= 16 && hour <= 20) modifier = 26;
    else if (hour >= 7 && hour <= 9) modifier = 10;
    else modifier = -18;
  } else if (building.category === 'Academic') {
    if (hour >= 9 && hour <= 15) modifier = 20;
    else if (hour > 17) modifier = -28;
  }

  const percentage = Math.max(8, Math.min(96, building.crowdBase + modifier));
  let label = 'Quiet';
  let seatsEstimate = 'Plenty of open seating';

  if (percentage >= 75) {
    label = 'Busy';
    seatsEstimate = 'Limited seating available';
  } else if (percentage >= 48) {
    label = 'Moderate';
    seatsEstimate = 'Shared tables available';
  }

  return { percentage, label, seatsEstimate };
}

/**
 * Rule-based Smart Commute Analyzer for student class schedules.
 * Calculates Dijkstra transitions between consecutive classes and suggests shuttles or coffee breaks.
 */
export function analyzeScheduleTransitions(scheduleItems, day, paceMetersPerMin = 82, activeBarriers = []) {
  const dayClasses = scheduleItems
    .filter((item) => item.day === day)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const transitions = [];

  for (let i = 0; i < dayClasses.length - 1; i++) {
    const current = dayClasses[i];
    const next = dayClasses[i + 1];

    const gapMinutes = timeToMinutes(next.startTime) - timeToMinutes(current.endTime);
    const route = findShortestPath({
      startBuildingId: current.buildingId,
      endBuildingId: next.buildingId,
      mode: 'fastest',
      paceMetersPerMin,
      activeBarriers,
    });

    const walkMinutes = route.found ? route.estimatedMinutes : 8;
    const bufferMinutes = gapMinutes - walkMinutes;

    // Check if a shuttle connects these two buildings directly
    const connectingShuttle = SHUTTLE_ROUTES.find((shuttle) => {
      const fromIdx = shuttle.stops.findIndex((s) => s.buildingId === current.buildingId);
      const toIdx = shuttle.stops.findIndex((s) => s.buildingId === next.buildingId);
      return fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx;
    });

    let status = 'Comfortable';
    let recommendation = `Walk ${route.totalDistance || 0} m (${walkMinutes} min). You arrive with ${bufferMinutes} min to spare.`;

    if (gapMinutes < 0) {
      status = 'Overlap';
      recommendation = 'Class times overlap. Adjust your schedule start or end times.';
    } else if (bufferMinutes < 0) {
      status = 'Tight';
      recommendation = connectingShuttle
        ? `Walk takes ${walkMinutes} min for a ${gapMinutes} min gap. Board the ${connectingShuttle.name} or notify your instructor.`
        : `Walk takes ${walkMinutes} min for a ${gapMinutes} min gap. Use a brisk pace or bike share.`;
    } else if (bufferMinutes <= 3) {
      status = 'Tight';
      recommendation = `Only ${bufferMinutes} min buffer after a ${walkMinutes} min walk. Leave promptly from ${current.room}.`;
    } else if (gapMinutes >= 20 && gapMinutes <= 60) {
      status = 'Break Opportunity';
      recommendation = `${bufferMinutes} min spare time. Stop by Commons Student Union or Founders Book Cafe on your way.`;
    }

    transitions.push({
      id: `${current.id}_${next.id}`,
      fromClass: current,
      toClass: next,
      gapMinutes,
      walkMinutes,
      distanceMeters: route.found ? route.totalDistance : 0,
      bufferMinutes,
      status,
      recommendation,
      connectingShuttle: connectingShuttle ? connectingShuttle.name : null,
      route,
    });
  }

  return { dayClasses, transitions };
}

export function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Simulated Rule-Based Campus Assistant (Natural Language Intent & Recommendation Engine).
 * Clearly demonstrates client-side query parsing without external LLM calls.
 */
export function processCampusQuery(rawQuery, { currentHour = 11, paceMetersPerMin = 82, activeBarriers = [], originId = 'transit_hub' }) {
  const q = rawQuery.toLowerCase().trim();
  if (!q) {
    return null;
  }

  // 1. Check for explicit "from X to Y" routing query
  const mentionedBuildings = findMentionedBuildings(q);
  const wantsAccessible = /access|wheelchair|step-free|ramp|elevator|no stairs/.test(q);
  const wantsSheltered = /rain|cover|shelter|dry|indoor|umbrella|skybridge/.test(q);
  const routeMode = wantsAccessible ? 'accessible' : wantsSheltered ? 'sheltered' : 'fastest';

  if (mentionedBuildings.length >= 2 || (/route|walk|get to|navigate|how do i|directions/.test(q) && mentionedBuildings.length >= 1)) {
    const startB = mentionedBuildings.length >= 2 ? mentionedBuildings[0] : BUILDINGS.find((b) => b.id === originId) || BUILDINGS[9];
    const endB = mentionedBuildings.length >= 2 ? mentionedBuildings[1] : mentionedBuildings[0];

    const route = findShortestPath({
      startBuildingId: startB.id,
      endBuildingId: endB.id,
      mode: routeMode,
      paceMetersPerMin,
      activeBarriers,
    });

    if (!route.found) {
      return {
        intentTag: 'Route Planning',
        title: `Route Unavailable (${startB.shortName} to ${endB.shortName})`,
        summary: route.reason,
        recommendations: [],
        suggestedRoute: null,
      };
    }

    return {
      intentTag: wantsAccessible ? 'Accessible Route' : wantsSheltered ? 'Weather-Sheltered Route' : 'Route Planning',
      title: `${startB.shortName} to ${endB.shortName}`,
      summary: `Recommended ${routeMode} route covers ${route.totalDistance} m in roughly ${route.estimatedMinutes} min (${route.coveredRatio}% covered walkways${route.isStepFree ? ', fully step-free' : ', includes stairs'}).`,
      recommendations: [
        {
          building: endB,
          occupancy: predictBuildingOccupancy(endB, currentHour),
          reason: route.steps[0]?.instruction || 'Direct campus corridor available.',
        },
      ],
      suggestedRoute: {
        fromId: startB.id,
        toId: endB.id,
        mode: routeMode,
      },
    };
  }

  // 2. Study spot / quiet / outlets query
  if (/study|quiet|silent|outlet|power|library|focus|read|exam/.test(q)) {
    const candidates = BUILDINGS.filter((b) => b.studyFriendly && isBuildingOpenAtHour(b, currentHour))
      .map((b) => ({
        building: b,
        occupancy: predictBuildingOccupancy(b, currentHour),
        score: (b.quietZone ? 25 : 0) + (100 - predictBuildingOccupancy(b, currentHour).percentage),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return {
      intentTag: 'Smart Study Finder',
      title: 'Best Open Study Spots Right Now',
      summary: `Ranked by quiet-zone availability, power outlet access, and simulated occupancy at ${formatHour(currentHour)}.`,
      recommendations: candidates.map((c) => ({
        building: c.building,
        occupancy: c.occupancy,
        reason: `${c.building.quietZone ? 'Designated quiet spaces' : 'Collaborative tables'} · ${c.occupancy.seatsEstimate}`,
      })),
      suggestedRoute: candidates[0]
        ? { fromId: originId, toId: candidates[0].building.id, mode: routeMode }
        : null,
    };
  }

  // 3. Dining / food / coffee query
  if (/food|lunch|dinner|eat|coffee|espresso|cafe|hungry|snack|breakfast/.test(q)) {
    const foodPlaces = BUILDINGS.filter((b) => b.diningAvailable && isBuildingOpenAtHour(b, currentHour))
      .map((b) => {
        const route = findShortestPath({
          startBuildingId: originId,
          endBuildingId: b.id,
          mode: 'fastest',
          paceMetersPerMin,
          activeBarriers,
        });
        return {
          building: b,
          occupancy: predictBuildingOccupancy(b, currentHour),
          walkMinutes: route.found ? route.estimatedMinutes : 5,
          distance: route.found ? route.totalDistance : 300,
        };
      })
      .sort((a, b) => a.walkMinutes - b.walkMinutes)
      .slice(0, 3);

    return {
      intentTag: 'Dining & Coffee Guide',
      title: 'Nearby Dining & Coffee Options',
      summary: `Sorted by walking time from ${BUILDINGS.find((b) => b.id === originId)?.shortName || 'Central Station'} and current line density.`,
      recommendations: foodPlaces.map((item) => ({
        building: item.building,
        occupancy: item.occupancy,
        reason: `${item.walkMinutes} min walk (${item.distance} m) · ${item.occupancy.label} crowd level`,
      })),
      suggestedRoute: foodPlaces[0]
        ? { fromId: originId, toId: foodPlaces[0].building.id, mode: 'fastest' }
        : null,
    };
  }

  // 4. Shuttle / bus query
  if (/shuttle|bus|transit|loop|ride/.test(q)) {
    return {
      intentTag: 'Campus Shuttle Info',
      title: 'Active Campus Shuttle Loops',
      summary: 'Both Blue Express (every 6 min) and North Science & Arts Loop (every 10 min) are operating with step-free low-floor boarding and front bike racks.',
      recommendations: [
        {
          building: BUILDINGS.find((b) => b.id === 'transit_hub'),
          occupancy: predictBuildingOccupancy(BUILDINGS.find((b) => b.id === 'transit_hub'), currentHour),
          reason: 'Blue Express departs every 6 min · North Loop departs every 10 min',
        },
        {
          building: BUILDINGS.find((b) => b.id === 'turing'),
          occupancy: predictBuildingOccupancy(BUILDINGS.find((b) => b.id === 'turing'), currentHour),
          reason: 'Direct drop-off at North Science District (5 min via Blue Express)',
        },
      ],
      suggestedRoute: { fromId: originId, toId: 'transit_hub', mode: 'fastest' },
    };
  }

  // 5. Fallback / single building lookup
  if (mentionedBuildings.length === 1) {
    const b = mentionedBuildings[0];
    const occ = predictBuildingOccupancy(b, currentHour);
    const route = findShortestPath({
      startBuildingId: originId,
      endBuildingId: b.id,
      mode: routeMode,
      paceMetersPerMin,
      activeBarriers,
    });

    return {
      intentTag: 'Building Lookup',
      title: `${b.name} (${b.code})`,
      summary: `${b.description} Hours: ${b.hours}.`,
      recommendations: [
        {
          building: b,
          occupancy: occ,
          reason: `${route.found ? `${route.estimatedMinutes} min walk (${route.totalDistance} m)` : 'Accessible on campus'} · ${occ.label} (${occ.percentage}%)`,
        },
      ],
      suggestedRoute: { fromId: originId, toId: b.id, mode: routeMode },
    };
  }

  // General helpful fallback
  const openTop = BUILDINGS.slice(0, 3).map((b) => ({
    building: b,
    occupancy: predictBuildingOccupancy(b, currentHour),
    reason: `${b.zone} · ${b.hours}`,
  }));

  return {
    intentTag: 'Campus Overview',
    title: 'Northbridge Campus Recommendations',
    summary: 'Try asking about quiet study spaces, step-free routes, coffee options, shuttles, or specific buildings like Turing Hall or Founders Library.',
    recommendations: openTop,
    suggestedRoute: null,
  };
}

function findMentionedBuildings(query) {
  const matches = [];
  const aliasMap = {
    library: ['library', 'founders', 'lib', 'books'],
    turing: ['turing', 'engineering', 'cs', 'robotics', 'tur'],
    union: ['union', 'commons', 'dining', 'food hall', 'uni'],
    athletics: ['gym', 'athletic', 'wellness', 'pool', 'fitness', 'pavilion'],
    biomed: ['biomed', 'biology', 'life science', 'bio'],
    phys_sci: ['maxwell', 'physics', 'physical', 'phy'],
    humanities: ['alden', 'humanities', 'writing', 'hum'],
    arts: ['mercer', 'art', 'arts', 'design', 'gallery'],
    admin: ['registrar', 'admin', 'services', 'id card', 'helpdesk'],
    transit_hub: ['central station', 'transit', 'bus', 'station', 'hub'],
    health: ['health', 'clinic', 'pharmacy', 'counseling', 'med'],
    innovation: ['maker', 'foundry', 'startup', '3d print', 'lab'],
    residence_north: ['residence', 'dorm', 'north commons', 'res'],
    auditorium: ['auditorium', 'symphony', 'concert', 'aud'],
  };

  for (const building of BUILDINGS) {
    const aliases = aliasMap[building.id] || [building.shortName.toLowerCase()];
    let bestIndex = Infinity;
    for (const alias of aliases) {
      const idx = query.indexOf(alias);
      if (idx !== -1 && idx < bestIndex) {
        bestIndex = idx;
      }
    }
    if (bestIndex !== Infinity) {
      matches.push({ building, index: bestIndex });
    }
  }

  return matches.sort((a, b) => a.index - b.index).map((m) => m.building);
}

export function formatHour(hourDecimal) {
  const h = Math.floor(hourDecimal);
  const m = Math.round((hourDecimal - h) * 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${suffix}`;
}
