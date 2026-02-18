import { useState } from 'react';
import type { JobCreateRequest } from '../../types/job';
import MapView from '../Map/MapView';
import AOIDrawTool from '../Map/AOIDrawTool';
import WKTSelector from '../Map/WKTSelector';
import { uploadWkt } from '../../services/api';

interface Props {
  formData: Partial<JobCreateRequest>;
  updateForm: (u: Partial<JobCreateRequest>) => void;
}

export default function AreaStep({ formData, updateForm }: Props) {
  const [mode, setMode] = useState<'select' | 'draw'>('select');
  const [drawnWkt, setDrawnWkt] = useState('');
  const [customName, setCustomName] = useState('');

  const handleDrawnWkt = (wkt: string) => {
    setDrawnWkt(wkt);
  };

  const handleSaveDrawn = async () => {
    if (!customName || !drawnWkt) return;
    try {
      await uploadWkt(customName, drawnWkt);
      updateForm({ wkt_name: customName });
    } catch (error) {
      console.error('Failed to save WKT:', error);
    }
  };

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Select Area of Interest</h3>

      <div className="flex gap-4 mb-4">
        <button
          onClick={() => setMode('select')}
          className={`px-4 py-2 text-sm rounded-lg ${
            mode === 'select' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
          }`}
        >
          Select Existing
        </button>
        <button
          onClick={() => setMode('draw')}
          className={`px-4 py-2 text-sm rounded-lg ${
            mode === 'draw' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
          }`}
        >
          Draw on Map
        </button>
      </div>

      {mode === 'select' ? (
        <WKTSelector value={formData.wkt_name || ''} onChange={(name) => updateForm({ wkt_name: name })} />
      ) : (
        <div className="space-y-4">
          <MapView className="h-96">
            <AOIDrawTool onWKTChange={handleDrawnWkt} />
          </MapView>
          {drawnWkt && (
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">Save as</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="my_area"
                  className="w-full rounded-lg border-gray-300 border px-3 py-2 text-sm"
                />
              </div>
              <button
                onClick={handleSaveDrawn}
                disabled={!customName}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                Save & Select
              </button>
            </div>
          )}
        </div>
      )}

      {formData.wkt_name && (
        <div className="mt-4 p-3 bg-green-50 text-green-800 text-sm rounded-lg">
          Selected: <strong>{formData.wkt_name}</strong>
        </div>
      )}
    </div>
  );
}
