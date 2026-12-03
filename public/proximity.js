export const radii = [5, 10, 25, 50];

export function validPoint(point) {
    return !!point && Number.isFinite(point.lat) && Math.abs(point.lat) <= 90 &&
        Number.isFinite(point.lon) && Math.abs(point.lon) <= 180;
}

export function distanceKm(point, aircraft) {
    if (!validPoint(point) || !validPoint(aircraft)) return NaN;
    const rad = Math.PI / 180;
    const dlat = (aircraft.lat - point.lat) * rad;
    const dlon = (aircraft.lon - point.lon) * rad;
    const h = Math.sin(dlat / 2) ** 2 +
        Math.cos(point.lat * rad) * Math.cos(aircraft.lat * rad) * Math.sin(dlon / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}

export function nearbyAircraft(list, point, radius, now = Date.now()) {
    if (!Array.isArray(list) || !validPoint(point) || !Number.isFinite(radius) ||
        radius <= 0 || radius > 50 || !Number.isFinite(now)) return [];
    return list
        .filter(aircraft => validPoint(aircraft) && aircraft.ground === false &&
            Number.isFinite(aircraft.positionAt) && aircraft.positionAt > 0 &&
            now - aircraft.positionAt <= 120000 && aircraft.positionAt <= now + 10000)
        .map(aircraft => ({ ...aircraft, distanceKm: distanceKm(point, aircraft) }))
        .filter(aircraft => aircraft.distanceKm <= radius)
        .sort((a, b) => a.distanceKm - b.distanceKm);
}
