import { useSettings } from '../context/SettingsContext';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Tag, Save, Monitor, FileText } from 'lucide-react';

export default function RatePlan() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const { currencySymbol } = useSettings();
  
  // Data
  const [settings, setSettings] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [settingsRes, servicesRes] = await Promise.all([
        fetch('/api/settings', { headers }),
        fetch('/api/services', { headers })
      ]);
      if (settingsRes.ok) setSettings(await settingsRes.json());
      if (servicesRes.ok) setServices(await servicesRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSetting = async (key: string, value: string) => {
    if (!token) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ key, value })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateServicePrice = async (id: number, price: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/services/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ price })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full bg-slate-50 overflow-hidden p-6 gap-6 animate-pulse">
        <div className="flex-1 bg-white border border-slate-300 shadow-sm flex flex-col p-6 rounded-lg">
          <div className="w-1/3 h-6 bg-slate-300 rounded mb-6"></div>
          <div className="flex gap-4">
            <div className="w-1/2 h-20 bg-slate-200 rounded"></div>
            <div className="w-1/2 h-20 bg-slate-200 rounded"></div>
          </div>
        </div>
        <div className="w-80 bg-white border border-slate-300 shadow-sm flex flex-col rounded-lg">
          <div className="h-10 bg-slate-200 w-full rounded-t"></div>
          <div className="p-4 flex flex-col gap-4">
             {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded w-full"></div>)}
          </div>
        </div>
      </div>
    );
  }

  const browsingRate = settings.find(s => s.key === 'browsing_rate_per_hour');
  const minBrowsing = settings.find(s => s.key === 'min_browsing_charge');

  return (
    <div className="flex h-full bg-slate-50 overflow-hidden">
      <div className="flex-1 p-8 overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Tag className="w-6 h-6 text-red-600" />
            Rate Plan Management
          </h1>
          <p className="text-slate-600 mt-1">Adjust pricing for terminal usage and direct services.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Terminal Pricing */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6 h-fit">
            <h2 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
              <Monitor className="w-5 h-5 text-red-500" />
              Terminal Pricing
            </h2>
            
            <div className="space-y-6">
              {browsingRate && (
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-700">Browsing Rate Per Hour ({currencySymbol})</label>
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      defaultValue={browsingRate.value}
                      onBlur={(e) => {
                        if (e.target.value !== browsingRate.value) {
                          handleUpdateSetting('browsing_rate_per_hour', e.target.value);
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-slate-300 rounded focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none font-medium"
                    />
                    <button className="px-4 py-2 bg-red-50 text-red-700 font-bold rounded border border-red-200 hover:bg-red-100 transition-colors">
                      <Save size={16} />
                    </button>
                  </div>
                </div>
              )}

              {minBrowsing && (
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-700">Minimum Browsing Charge ({currencySymbol})</label>
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      defaultValue={minBrowsing.value}
                      onBlur={(e) => {
                        if (e.target.value !== minBrowsing.value) {
                          handleUpdateSetting('min_browsing_charge', e.target.value);
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-slate-300 rounded focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none font-medium"
                    />
                    <button className="px-4 py-2 bg-red-50 text-red-700 font-bold rounded border border-red-200 hover:bg-red-100 transition-colors">
                      <Save size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Service Pricing */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6 h-fit">
            <h2 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
              <FileText className="w-5 h-5 text-red-500" />
              Service Pricing
            </h2>
            
            <div className="space-y-4">
              {services.map(srv => (
                <div key={srv.id} className="flex flex-col gap-2 p-3 bg-slate-50 border border-slate-100 rounded-lg">
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-bold text-slate-800">{srv.name}</label>
                    <span className="px-2 py-0.5 bg-slate-200 text-slate-700 text-[10px] font-bold rounded uppercase tracking-wider">
                      {srv.type}
                    </span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className="text-slate-500 font-bold">{currencySymbol}</span>
                    <input 
                      type="number" 
                      defaultValue={srv.price}
                      onBlur={(e) => {
                        const newPrice = parseFloat(e.target.value);
                        if (!isNaN(newPrice) && newPrice !== srv.price) {
                          handleUpdateServicePrice(srv.id, newPrice);
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-slate-300 rounded bg-white focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none font-medium"
                    />
                    <button className="px-4 py-2 bg-red-50 text-red-700 font-bold rounded border border-red-200 hover:bg-red-100 transition-colors">
                      <Save size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {services.length === 0 && (
                 <div className="text-sm text-slate-500 text-center py-4">No active services found. Add them in Settings.</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
