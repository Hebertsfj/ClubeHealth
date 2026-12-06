import * as Location from 'expo-location';

export async function requestLocationPermission() {
  const permission = await Location.requestForegroundPermissionsAsync();
  return permission.granted;
}

export function watchLocation(onPosition, onError) {
  return Location.watchPositionAsync(
    {accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 3},
    onPosition,
    () => onError('unavailable'),
  );
}
