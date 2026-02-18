import { MapContainer, TileLayer } from 'react-leaflet';

interface MapViewProps {
  center?: [number, number];
  zoom?: number;
  children?: React.ReactNode;
  className?: string;
}

export default function MapView({
  center = [46.8, 8.2],
  zoom = 8,
  children,
  className = 'h-96',
}: MapViewProps) {
  return (
    <div className={className}>
      <MapContainer center={center} zoom={zoom} className="h-full w-full rounded-lg">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {children}
      </MapContainer>
    </div>
  );
}
