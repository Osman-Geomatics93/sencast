import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchStacItems, getStacCollections } from '../../services/api';
import MapView from '../Map/MapView';
import { Marker, Popup, Rectangle } from 'react-leaflet';
import L from 'leaflet';

export default function STACBrowser() {
  const [collection, setCollection] = useState<string>('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const { data: collections } = useQuery({
    queryKey: ['stac-collections'],
    queryFn: getStacCollections,
  });

  const { data: items, isLoading } = useQuery({
    queryKey: ['stac-items', collection, dateRange],
    queryFn: () =>
      searchStacItems({
        collection: collection || undefined,
        datetime:
          dateRange.start && dateRange.end
            ? `${dateRange.start}/${dateRange.end}`
            : undefined,
      }),
  });

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Collection</label>
            <select
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
              className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
            >
              <option value="">All Collections</option>
              {collections?.collections?.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="rounded-lg border-gray-300 border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End</label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="rounded-lg border-gray-300 border px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Map */}
      <MapView className="h-[500px]">
        {items?.features?.map((item: any) => {
          if (!item.bbox || item.bbox.length < 4) return null;
          const bounds: [[number, number], [number, number]] = [
            [item.bbox[1], item.bbox[0]],
            [item.bbox[3], item.bbox[2]],
          ];
          return (
            <Rectangle
              key={item.id}
              bounds={bounds}
              pathOptions={{ color: '#3b82f6', weight: 2, fillOpacity: 0.1 }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-medium">{item.id}</div>
                  <div>Date: {item.properties?.datetime?.slice(0, 10)}</div>
                  <div>Sensor: {item.properties?.sensor}</div>
                  <div>Processor: {item.properties?.processor}</div>
                  <div>Assets: {Object.keys(item.assets || {}).length}</div>
                </div>
              </Popup>
            </Rectangle>
          );
        })}
      </MapView>

      {/* Items table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <h4 className="text-sm font-medium text-gray-700">
            STAC Items ({items?.numberMatched || 0})
          </h4>
          {isLoading && <span className="text-xs text-gray-400">Loading...</span>}
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">ID</th>
              <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Date</th>
              <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Sensor</th>
              <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Processor</th>
              <th className="text-left px-4 py-2 font-medium text-gray-500 text-xs">Assets</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items?.features?.map((item: any) => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-gray-900 text-xs font-mono">{item.id}</td>
                <td className="px-4 py-2 text-gray-600 text-xs">
                  {item.properties?.datetime?.slice(0, 10)}
                </td>
                <td className="px-4 py-2 text-gray-600 text-xs">{item.properties?.sensor}</td>
                <td className="px-4 py-2 text-gray-600 text-xs">{item.properties?.processor}</td>
                <td className="px-4 py-2 text-gray-600 text-xs">
                  {Object.keys(item.assets || {}).length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
