import {useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';
import {requestLocationPermission, watchLocation} from './location';
import {distanceBetween} from './metrics';

const initialWorkout = {
  status: 'idle', startedAt: null, elapsedMs: 0, meters: 0, segments: [], gps: 'idle',
};

export function useRun() {
  const [workout, setWorkout] = useState(initialWorkout);
  const liveWorkout = useRef(initialWorkout);
  const tracker = useRef({watch: null, generation: 0, activeSince: null, elapsedMs: 0, lastPoint: null, lastFixAt: null});

  function publish(changes) {
    const next = {...liveWorkout.current, ...changes};
    liveWorkout.current = next;
    setWorkout(next);
    return next;
  }

  function stopWatch() {
    const state = tracker.current;
    state.generation++;
    state.watch?.remove();
    state.watch = null;
  }

  useEffect(() => {
    return () => stopWatch();
  }, []);

  useEffect(() => {
    if (workout.status !== 'running') return;
    const interval = setInterval(() => {
      const state = tracker.current;
      if (state.activeSince !== null) {
        publish({elapsedMs: state.elapsedMs + Date.now() - state.activeSince});
      }
    }, 250);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background' && liveWorkout.current.status === 'running') pause();
    });
    return () => { clearInterval(interval); appState.remove(); };
  }, [workout.status]);

  function record({coords, timestamp}, generation) {
    const state = tracker.current;
    if (state.generation !== generation || state.activeSince === null) return;
    const {latitude, longitude, accuracy} = coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(timestamp)) return;
    if (timestamp < state.activeSince - 3000) return;
    if (!Number.isFinite(accuracy) || accuracy > 35) {
      if (liveWorkout.current.gps !== 'weak') publish({gps: 'weak'});
      return;
    }

    const point = {latitude, longitude, accuracy, timestamp};
    const previous = state.lastPoint;
    const {segments, meters} = liveWorkout.current;
    if (state.lastFixAt !== null && timestamp <= state.lastFixAt) return;
    const gap = state.lastFixAt !== null && timestamp - state.lastFixAt > 30000;
    state.lastFixAt = timestamp;
    if (!previous || gap) {
      state.lastPoint = point;
      publish({segments: [...segments, [point]], gps: 'ready'});
      return;
    }

    const duration = (timestamp - previous.timestamp) / 1000;
    if (duration <= 0) return;
    const distance = distanceBetween(previous, point);
    const minimum = Math.max(4, Math.min(previous.accuracy, accuracy) * 0.5);
    if (distance < minimum || distance / duration > 12) {
      if (liveWorkout.current.gps !== 'ready') publish({gps: 'ready'});
      return;
    }
    state.lastPoint = point;
    const segment = [...segments[segments.length - 1], point];
    publish({segments: [...segments.slice(0, -1), segment], meters: meters + distance, gps: 'ready'});
  }

  async function start() {
    const state = tracker.current;
    const before = liveWorkout.current.status;
    if (before !== 'idle' && before !== 'paused') return;
    const generation = ++state.generation;
    publish({status: 'requesting', gps: 'searching'});
    try {
      const granted = await requestLocationPermission();
      if (state.generation !== generation) return;
      if (!granted) {
        publish({status: before, gps: 'denied'});
        return;
      }
      state.activeSince = Date.now();
      state.lastPoint = null;
      state.lastFixAt = null;
      publish({status: 'running', startedAt: liveWorkout.current.startedAt ?? state.activeSince});
      const watch = await watchLocation(
        (sample) => record(sample, generation),
        (gps) => {
          if (state.generation !== generation) return;
          if (gps === 'denied') pause();
          publish({gps});
        }
      );
      if (state.generation !== generation) watch.remove();
      else state.watch = watch;
    } catch {
      if (state.generation === generation) {
        const current = liveWorkout.current.status;
        publish({status: current === 'requesting' ? before : current, gps: 'unavailable'});
      }
    }
  }

  function stop(status) {
    const state = tracker.current;
    if (state.activeSince !== null) {
      state.elapsedMs += Date.now() - state.activeSince;
      state.activeSince = null;
    }
    state.lastPoint = null;
    state.lastFixAt = null;
    stopWatch();
    return publish({status, elapsedMs: state.elapsedMs});
  }

  function pause() { stop('paused'); }
  function finish() { return stop('finished'); }
  return {workout, start, pause, finish};
}
