const emptyTotals = {meters:0, elapsedMs:0, count:0};

export function weekKey(now = new Date()) {
  const monday = new Date(now);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const pad = value => String(value).padStart(2, '0');
  return [monday.getFullYear(), pad(monday.getMonth() + 1), pad(monday.getDate())].join('-');
}

export function totalsForWeek(totals, week) {
  return totals?.week === week ? totals : emptyTotals;
}

export function addWorkout(totals, workout, finishedAt) {
  const week = weekKey(finishedAt);
  const previous = totalsForWeek(totals, week);
  return {
    week,
    meters: previous.meters + workout.meters,
    elapsedMs: previous.elapsedMs + workout.elapsedMs,
    count: previous.count + 1,
  };
}

export function weeklyDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  if (seconds < 60) return seconds + ' s';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return [hours && hours + ' h', minutes && minutes + ' min'].filter(Boolean).join(' ');
}
