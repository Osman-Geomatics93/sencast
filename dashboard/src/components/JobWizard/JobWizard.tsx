import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateJob } from '../../hooks/useJobs';
import type { JobCreateRequest } from '../../types/job';
import SensorStep from './SensorStep';
import AreaStep from './AreaStep';
import DateStep from './DateStep';
import ProcessorStep from './ProcessorStep';
import AdapterStep from './AdapterStep';
import ReviewStep from './ReviewStep';

const STEPS = ['Sensor', 'Area', 'Dates', 'Processors', 'Adapters', 'Review'];

export default function JobWizard() {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const createJob = useCreateJob();

  const [formData, setFormData] = useState<Partial<JobCreateRequest>>({
    sensor: '',
    wkt_name: '',
    start_date: '',
    end_date: '',
    resolution: '',
    processors: [],
    adapters: ['GEOTIFF'],
    processor_config: {},
    adapter_config: {},
  });

  const updateForm = (updates: Partial<JobCreateRequest>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const handleSubmit = async () => {
    try {
      const job = await createJob.mutateAsync(formData as JobCreateRequest);
      navigate(`/jobs/${job.id}`);
    } catch (error) {
      console.error('Failed to create job:', error);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 0: return !!formData.sensor;
      case 1: return !!formData.wkt_name;
      case 2: return !!formData.start_date && !!formData.end_date;
      case 3: return (formData.processors?.length ?? 0) > 0;
      case 4: return (formData.adapters?.length ?? 0) > 0;
      default: return true;
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0: return <SensorStep formData={formData} updateForm={updateForm} />;
      case 1: return <AreaStep formData={formData} updateForm={updateForm} />;
      case 2: return <DateStep formData={formData} updateForm={updateForm} />;
      case 3: return <ProcessorStep formData={formData} updateForm={updateForm} />;
      case 4: return <AdapterStep formData={formData} updateForm={updateForm} />;
      case 5: return <ReviewStep formData={formData} />;
      default: return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Step indicator */}
      <div className="flex items-center mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center flex-1">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
              i < step ? 'bg-primary-600 text-white' :
              i === step ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-600' :
              'bg-gray-200 text-gray-500'
            }`}>
              {i < step ? '\u2713' : i + 1}
            </div>
            <span className={`ml-2 text-sm ${i === step ? 'font-medium text-gray-900' : 'text-gray-500'}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-gray-200 mx-4" />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        {renderStep()}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Back
        </button>
        {step < STEPS.length - 1 ? (
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canProceed()}
            className="px-6 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={createJob.isPending}
            className="px-6 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {createJob.isPending ? 'Submitting...' : 'Submit Job'}
          </button>
        )}
      </div>
    </div>
  );
}
