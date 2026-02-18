import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-draw';

// Fix leaflet-draw "type is not defined" bug with metric readableArea
const LDrawLocal = (L as any).drawLocal;
if (LDrawLocal?.draw?.handlers?.polygon?.tooltip) {
  // Ensure the draw locale is initialized
}
if (typeof (L.GeometryUtil as any)?.readableArea === 'function') {
  const origReadableArea = (L.GeometryUtil as any).readableArea;
  (L.GeometryUtil as any).readableArea = function (area: number, isMetric?: boolean, precision?: any) {
    try {
      return origReadableArea(area, isMetric ?? true, precision);
    } catch {
      return '';
    }
  };
}

interface AOIDrawToolProps {
  onWKTChange: (wkt: string) => void;
}

export default function AOIDrawTool({ onWKTChange }: AOIDrawToolProps) {
  const map = useMap();
  const drawnItemsRef = useRef(new L.FeatureGroup());

  useEffect(() => {
    const drawnItems = drawnItemsRef.current;
    map.addLayer(drawnItems);

    const drawControl = new (L.Control as any).Draw({
      edit: { featureGroup: drawnItems },
      draw: {
        polygon: { allowIntersection: false, shapeOptions: { color: '#3b82f6' }, metric: true },
        rectangle: { shapeOptions: { color: '#3b82f6' }, metric: true },
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
      },
    });
    map.addControl(drawControl);

    const handleCreated = (e: any) => {
      drawnItems.clearLayers();
      const layer = e.layer;
      drawnItems.addLayer(layer);

      // Convert to WKT
      const latlngs = layer.getLatLngs()[0];
      const coords = latlngs
        .map((ll: L.LatLng) => `${ll.lng.toFixed(6)} ${ll.lat.toFixed(6)}`)
        .join(', ');
      const first = latlngs[0];
      const wkt = `POLYGON ((${coords}, ${first.lng.toFixed(6)} ${first.lat.toFixed(6)}))`;
      onWKTChange(wkt);
    };

    map.on(L.Draw.Event.CREATED, handleCreated);

    return () => {
      map.removeControl(drawControl);
      map.removeLayer(drawnItems);
      map.off(L.Draw.Event.CREATED, handleCreated);
    };
  }, [map, onWKTChange]);

  return null;
}
