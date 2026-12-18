import walkingRoutes from './campusWalkingRoutes.json' with { type: 'json' };

export const walkingOrigin = walkingRoutes.origin;
export const routeTo = (venueId) => walkingRoutes.routes[venueId];

export function estimateWalkingMinutes(route) {
  let meters = 0;
  for (let index = 1; index < route.length; index++) {
    const [lng, lat] = route[index];
    const [previousLng, previousLat] = route[index - 1];
    meters += Math.hypot((lng - previousLng) * 90170, (lat - previousLat) * 111195);
  }
  return Math.max(1, Math.ceil(meters / 75));
}

export function walkingMinutesTo(venueId) {
  const route = routeTo(venueId);
  return route ? estimateWalkingMinutes(route) : null;
}
