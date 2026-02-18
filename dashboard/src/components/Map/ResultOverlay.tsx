import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

interface ResultOverlayProps {
  imageUrl: string;
  bounds: [[number, number], [number, number]];
}

export default function ResultOverlay({ imageUrl, bounds }: ResultOverlayProps) {
  const map = useMap();
  const [overlay, setOverlay] = useState<L.ImageOverlay | null>(null);

  useEffect(() => {
    const imgOverlay = L.imageOverlay(imageUrl, bounds, { opacity: 0.7 });
    imgOverlay.addTo(map);
    map.fitBounds(bounds);
    setOverlay(imgOverlay);

    return () => {
      imgOverlay.remove();
    };
  }, [map, imageUrl, bounds]);

  return null;
}
