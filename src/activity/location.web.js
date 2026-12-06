export async function requestLocationPermission() {
  if (!navigator.geolocation) return false;
  const permission = await navigator.permissions?.query({name:'geolocation'}).catch(() => null);
  return permission?.state !== 'denied';
}

export function watchLocation(onPosition, onError) {
  const watchId = navigator.geolocation.watchPosition(
    onPosition,
    ({code}) => onError(code === 1 ? 'denied' : 'unavailable'),
    {enableHighAccuracy:true, maximumAge:0},
  );
  return {remove: () => navigator.geolocation.clearWatch(watchId)};
}
