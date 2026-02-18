import MapView from '../Map/MapView';
import ResultOverlay from '../Map/ResultOverlay';

interface Props {
  imageUrl: string;
  bounds: [[number, number], [number, number]];
}

export default function COGPreview({ imageUrl, bounds }: Props) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200">
        <h4 className="text-sm font-medium text-gray-700">GeoTIFF Preview</h4>
      </div>
      <MapView className="h-96">
        <ResultOverlay imageUrl={imageUrl} bounds={bounds} />
      </MapView>
    </div>
  );
}
