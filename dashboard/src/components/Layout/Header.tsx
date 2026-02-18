import { useLocation } from 'react-router-dom';

const titles: Record<string, string> = {
  '/': 'Dashboard',
  '/create': 'Create Job',
  '/jobs': 'Jobs',
  '/schedule': 'Schedule',
  '/stac': 'STAC Catalog',
};

export default function Header() {
  const location = useLocation();
  const title = titles[location.pathname] || 'Sencast';

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
      <div className="flex items-center gap-4">
        <div className="w-2 h-2 rounded-full bg-green-500" title="API Connected" />
        <span className="text-sm text-gray-500">API Connected</span>
      </div>
    </header>
  );
}
