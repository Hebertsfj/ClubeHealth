export const tileSize = 256;
const latitudeLimit = 85.05112878;

export function project(point, zoom) {
  const size = tileSize * 2 ** zoom;
  const lat = Math.max(-latitudeLimit, Math.min(latitudeLimit, point.latitude));
  const sin = Math.sin(lat * Math.PI / 180);
  return {
    x: (point.longitude + 180) / 360 * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export function viewportFor(points, width, height, fit) {
  let zoom = 16;
  let center = project(points[points.length - 1], zoom);
  if (fit && points.length > 1) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const point of points) {
      const {x, y} = project(point, zoom);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    const availableWidth = Math.max(1, width - 48);
    const availableHeight = Math.max(1, height - 48);
    while (zoom > 1 && (right - left > availableWidth || bottom - top > availableHeight)) {
      left /= 2;
      right /= 2;
      top /= 2;
      bottom /= 2;
      zoom--;
    }
    center = {x: (left + right) / 2, y: (top + bottom) / 2};
  }
  return {zoom, left: center.x - width / 2, top: center.y - height / 2};
}

export function visibleTiles({zoom, left, top}, width, height) {
  const rows = 2 ** zoom;
  const tiles = [];
  const maxX = Math.ceil((left + width) / tileSize);
  const maxY = Math.min(rows, Math.ceil((top + height) / tileSize));
  for (let x = Math.floor(left / tileSize); x < maxX; x++) {
    for (let y = Math.max(0, Math.floor(top / tileSize)); y < maxY; y++) {
      const column = ((x % rows) + rows) % rows;
      tiles.push({
        id: zoom + '/' + x + '/' + y,
        url: 'https://tile.openstreetmap.org/' + zoom + '/' + column + '/' + y + '.png',
        left: x * tileSize - left,
        top: y * tileSize - top,
      });
    }
  }
  return tiles;
}
