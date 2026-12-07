import { BUILDINGS, GRAPH_EDGES, GRAPH_NODES } from '../data/campusData';

/**
 * Finds the shortest pedestrian path between two campus buildings using Dijkstra's algorithm.
 * Supports Fastest Walk, Step-Free Accessible (avoiding stairs & active barriers), and Weather-Sheltered modes.
 */
export function findShortestPath({
  startBuildingId,
  endBuildingId,
  mode = 'fastest',
  paceMetersPerMin = 82,
  activeBarriers = [],
}) {
  const startBuilding = BUILDINGS.find((b) => b.id === startBuildingId);
  const endBuilding = BUILDINGS.find((b) => b.id === endBuildingId);

  if (!startBuilding || !endBuilding) {
    return { found: false, reason: 'Select valid origin and destination buildings.' };
  }

  if (startBuilding.id === endBuilding.id) {
    return {
      found: true,
      sameBuilding: true,
      startBuilding,
      endBuilding,
      totalDistance: 0,
      estimatedMinutes: 0,
      pathNodeIds: [startBuilding.entranceNodeId],
      edgesUsed: [],
      steps: [
        {
          id: 'same',
          instruction: `You are already at ${startBuilding.name}.`,
          distance: 0,
          covered: startBuilding.hasCoveredAccess,
          accessible: startBuilding.accessible,
        },
      ],
      coveredRatio: 100,
      isStepFree: true,
    };
  }

  const startNode = startBuilding.entranceNodeId;
  const endNode = endBuilding.entranceNodeId;

  const blockedEdgeIds = new Set(
    activeBarriers.filter((b) => b.active && b.edgeId).map((b) => b.edgeId)
  );
  const blockedBarrierIds = new Set(
    activeBarriers.filter((b) => b.active && b.id).map((b) => b.id)
  );

  // Build adjacency list
  const adjacency = {};
  Object.keys(GRAPH_NODES).forEach((nodeId) => {
    adjacency[nodeId] = [];
  });

  GRAPH_EDGES.forEach((edge) => {
    const isBlockedByReport =
      blockedEdgeIds.has(edge.id) || (edge.barrierId && blockedBarrierIds.has(edge.barrierId));

    if (mode === 'accessible') {
      if (!edge.accessible || isBlockedByReport) return;
    }

    let weight = edge.distance;
    if (mode === 'sheltered') {
      weight = edge.covered ? edge.distance * 0.62 : edge.distance * 1.45;
    } else if (isBlockedByReport) {
      // Slight penalty even in fastest mode for active construction
      weight = edge.distance * 1.35;
    }

    adjacency[edge.from].push({ to: edge.to, edge, weight, isBlockedByReport });
    adjacency[edge.to].push({ to: edge.from, edge, weight, isBlockedByReport });
  });

  // Dijkstra
  const distances = {};
  const previous = {};
  const visited = new Set();

  Object.keys(GRAPH_NODES).forEach((nodeId) => {
    distances[nodeId] = Infinity;
    previous[nodeId] = null;
  });
  distances[startNode] = 0;

  while (true) {
    let closestNode = null;
    let smallestDist = Infinity;

    for (const nodeId of Object.keys(distances)) {
      if (!visited.has(nodeId) && distances[nodeId] < smallestDist) {
        smallestDist = distances[nodeId];
        closestNode = nodeId;
      }
    }

    if (closestNode === null || closestNode === endNode) break;
    visited.add(closestNode);

    for (const neighbor of adjacency[closestNode] || []) {
      if (visited.has(neighbor.to)) continue;
      const candidate = distances[closestNode] + neighbor.weight;
      if (candidate < distances[neighbor.to]) {
        distances[neighbor.to] = candidate;
        previous[neighbor.to] = {
          nodeId: closestNode,
          edge: neighbor.edge,
          isBlockedByReport: neighbor.isBlockedByReport,
        };
      }
    }
  }

  if (distances[endNode] === Infinity) {
    return {
      found: false,
      reason:
        mode === 'accessible'
          ? 'No step-free path available due to active barrier reports. Try clearing temporary barriers or switching route mode.'
          : 'No connecting path found between the selected locations.',
    };
  }

  // Reconstruct path
  const pathNodeIds = [];
  const edgesUsed = [];
  let cursor = endNode;

  while (cursor) {
    pathNodeIds.unshift(cursor);
    const prev = previous[cursor];
    if (prev) {
      edgesUsed.unshift({
        ...prev.edge,
        directionFrom: prev.nodeId,
        directionTo: cursor,
        hasNotice: prev.isBlockedByReport,
      });
      cursor = prev.nodeId;
    } else {
      cursor = null;
    }
  }

  const totalDistance = edgesUsed.reduce((sum, e) => sum + e.distance, 0);
  const coveredDistance = edgesUsed
    .filter((e) => e.covered)
    .reduce((sum, e) => sum + e.distance, 0);

  const estimatedMinutes = Math.max(1, Math.round(totalDistance / paceMetersPerMin));
  const coveredRatio = totalDistance > 0 ? Math.round((coveredDistance / totalDistance) * 100) : 0;
  const isStepFree = edgesUsed.every((e) => e.accessible && !e.hasNotice);

  const steps = edgesUsed.map((edge, index) => {
    const fromNode = GRAPH_NODES[edge.directionFrom];
    const toNode = GRAPH_NODES[edge.directionTo];
    const bearing = getCompassDirection(fromNode, toNode);
    const stepTags = [];
    if (edge.covered) stepTags.push('Covered');
    if (!edge.accessible) stepTags.push('Stairs');
    if (edge.hasNotice) stepTags.push('Construction Caution');

    return {
      id: `${edge.id}_${index}`,
      instruction: `Head ${bearing} along ${edge.label} toward ${toNode.label}`,
      distance: edge.distance,
      covered: edge.covered,
      accessible: edge.accessible,
      hasNotice: edge.hasNotice,
      note: stepTags.join(' · '),
    };
  });

  return {
    found: true,
    sameBuilding: false,
    startBuilding,
    endBuilding,
    mode,
    totalDistance,
    estimatedMinutes,
    coveredRatio,
    isStepFree,
    pathNodeIds,
    edgesUsed,
    steps,
  };
}

function getCompassDirection(fromNode, toNode) {
  const dx = toNode.x - fromNode.x;
  const dy = toNode.y - fromNode.y;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  if (angle >= -22.5 && angle < 22.5) return 'east';
  if (angle >= 22.5 && angle < 67.5) return 'southeast';
  if (angle >= 67.5 && angle < 112.5) return 'south';
  if (angle >= 112.5 && angle < 157.5) return 'southwest';
  if (angle >= 157.5 || angle < -157.5) return 'west';
  if (angle >= -157.5 && angle < -112.5) return 'northwest';
  if (angle >= -112.5 && angle < -67.5) return 'north';
  return 'northeast';
}

export function isBuildingOpenAtHour(building, hour) {
  if (building.openHour === 0 && building.closeHour === 24) return true;
  return hour >= building.openHour && hour < building.closeHour;
}
