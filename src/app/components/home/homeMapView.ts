import L from 'leaflet';

/** Keep the same values the map already uses for its first view. */
export const FULL_VIEW: L.FitBoundsOptions = { padding: [40, 40], maxZoom: 13 };
export const OUTLET_ZOOM = 15;

const EDGE = 16; // free space around the popup, in px
const FLY_SECONDS = 0.9;
const FAR_METRES = 1_500_000; // Texas to India: jump, do not fly over the ocean

let timer: ReturnType<typeof setTimeout> | undefined;

/** Stops the late check of an earlier click. Also call this on unmount. */
export function cancelPendingView() {
  if (timer) clearTimeout(timer);
  timer = undefined;
}

function moveTo(map: L.Map, center: L.LatLng, zoom: number, animate: boolean) {
  cancelPendingView();

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const far = map.getCenter().distanceTo(center) > FAR_METRES;

  if (animate && !calm && !far) {
    // flyTo stops the old flight by itself, so quick clicks are safe.
    map.flyTo(center, zoom, { duration: FLY_SECONDS });
    return;
  }

  const jump = () => map.setView(center, zoom, { animate: false });
  jump();
  // Leaflet ignores setView while a + / - zoom is still running (0.25s).
  timer = setTimeout(() => {
    if (map.getZoom() !== zoom || map.getCenter().distanceTo(center) > 50) jump();
  }, 350);
}

/** Full map: no popup, all Gujarat outlets in view. */
export function showAllOutlets(map: L.Map, bounds: L.LatLngBounds, animate = true) {
  map.closePopup();
  map.invalidateSize({ animate: false, pan: false });
  const padding = L.point(FULL_VIEW.padding as L.PointTuple);
  const zoom = Math.min(
    map.getBoundsZoom(bounds, false, padding.multiplyBy(2)),
    FULL_VIEW.maxZoom ?? map.getMaxZoom(),
  );
  // Middle of the bounds on the flat map, the same way fitBounds does it.
  const middle = map
    .project(bounds.getSouthWest(), zoom)
    .add(map.project(bounds.getNorthEast(), zoom))
    .divideBy(2);
  moveTo(map, map.unproject(middle, zoom), zoom, animate);
}

/** One outlet: popup open and fully inside the map. */
export function showOutlet(map: L.Map, marker: L.Marker, animate = true) {
  map.invalidateSize({ animate: false, pan: false });
  if (!marker.isPopupOpen()) marker.openPopup();

  // How far the popup reaches above the point of the pin.
  let above = 0;
  const box = marker.getPopup()?.getElement();
  if (box) {
    const mapTop = map.getContainer().getBoundingClientRect().top;
    const pinY = map.latLngToContainerPoint(marker.getLatLng()).y;
    above = pinY - (box.getBoundingClientRect().top - mapTop);
  }

  const height = map.getSize().y;
  const pad = Math.min(EDGE, Math.max(1, Math.floor((height - above) / 2)));
  const pinY = Math.min(Math.max(height / 2, above + pad), height - pad);
  const center = map.unproject(
    map.project(marker.getLatLng(), OUTLET_ZOOM).subtract([0, pinY - height / 2]),
    OUTLET_ZOOM,
  );
  moveTo(map, center, OUTLET_ZOOM, animate);
}
