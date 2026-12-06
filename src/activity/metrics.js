const earthRadiusMeters = 6371000;
const radians = (degrees) => degrees * Math.PI / 180;

export function distanceBetween(a, b) {
  const latitude = radians(b.latitude - a.latitude);
  const longitude = radians(b.longitude - a.longitude);
  const term = Math.sin(latitude / 2) ** 2
    + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(longitude / 2) ** 2;
  return 2 * earthRadiusMeters * Math.asin(Math.sqrt(Math.min(1, term)));
}

export function weightInKg(value) {
  const raw = String(value ?? '').trim().replace(',', '.');
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*(?:kg)?$/i);
  const weight = Number(match?.[1]);
  return weight > 0 && weight <= 500 ? weight : null;
}

const pad = (value) => String(value).padStart(2, '0');
export function clock(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(':');
}

export function workoutStats(workout, weight) {
  const km = workout.meters / 1000;
  const pace = km > 0 ? Math.round(workout.elapsedMs / 1000 / km) : null;
  return {
    distance: km.toFixed(2).replace('.', ','),
    pace: pace === null ? '—' : Math.floor(pace / 60) + '’' + pad(pace % 60) + '”',
    calories: weight === null ? '—' : String(Math.round(weight * km)),
    time: clock(workout.elapsedMs),
  };
}
