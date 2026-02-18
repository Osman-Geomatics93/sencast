import { useState } from 'react';
import ScheduleList from '../components/Schedule/ScheduleList';
import ScheduleForm from '../components/Schedule/ScheduleForm';

export default function SchedulePage() {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Scheduled Jobs</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
        >
          {showForm ? 'Cancel' : 'New Schedule'}
        </button>
      </div>
      {showForm && <ScheduleForm onClose={() => setShowForm(false)} />}
      <ScheduleList />
    </div>
  );
}
