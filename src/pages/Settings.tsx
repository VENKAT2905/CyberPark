import { useSettings } from '../context/SettingsContext';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Settings as SettingsIcon, Monitor, Tag, Plus, Trash2, Save } from 'lucide-react';

export default function Settings() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'systems' | 'services' | 'general'>('general');
  const [loading, setLoading] = useState(true);
  
  // Data
  const { settings, refreshSettings, currencySymbol } = useSettings();
  const [systems, setSystems] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  // Form states
  const [newSystemName, setNewSystemName] = useState('');
  const [newService, setNewService] = useState({ name: '', type: 'DOCUMENT', price: 0 });

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [sysRes, srvRes] = await Promise.all([
        fetch('/api/systems', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/services', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      if (sysRes.ok) setSystems(await sysRes.json());
      if (srvRes.ok) setServices(await srvRes.json());
      await refreshSettings();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Handlers
  const handleUpdateSetting = async (key: string, value: string) => {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ key, value })
      });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddSystem = async () => {
    if (!newSystemName) return;
    try {
      await fetch('/api/systems', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newSystemName })
      });
      setNewSystemName('');
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSystem = async (id: number) => {
    if (!confirm('Are you sure you want to delete this terminal?')) return;
    try {
      await fetch(`/api/systems/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddService = async () => {
    if (!newService.name || newService.price <= 0) return;
    try {
      await fetch('/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newService)
      });
      setNewService({ name: '', type: 'DOCUMENT', price: 0 });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteService = async (id: number) => {
    if (!confirm('Are you sure you want to delete this service?')) return;
    try {
      await fetch(`/api/services/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-slate-50 animate-pulse">
        <div className="bg-[#689f38] opacity-50 h-8 shadow shrink-0"></div>
        <div className="flex-1 flex overflow-hidden">
          <div className="w-64 bg-white border-r border-slate-200 shrink-0 p-4 flex flex-col gap-4">
             <div className="h-10 bg-slate-200 rounded w-full"></div>
             <div className="h-10 bg-slate-100 rounded w-full"></div>
             <div className="h-10 bg-slate-100 rounded w-full"></div>
          </div>
          <div className="flex-1 p-8">
             <div className="w-1/4 h-8 bg-slate-300 rounded mb-8"></div>
             <div className="flex flex-col gap-6">
               {[1,2,3,4].map(i => <div key={i} className="h-16 bg-slate-200 rounded-lg w-full max-w-2xl"></div>)}
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-[#689f38] text-white px-4 py-1.5 font-bold text-sm shadow shrink-0">
        System Settings & Configuration
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Nav */}
        <div className="w-64 bg-white border-r border-slate-200 shrink-0 p-4 flex flex-col gap-2">
          <button
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'general' ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <SettingsIcon size={18} />
            General Rules
          </button>
          <button
            onClick={() => setActiveTab('systems')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'systems' ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Monitor size={18} />
            Terminals (PCs)
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'services' ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Tag size={18} />
            Direct Services
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 p-8 overflow-y-auto">
          
          {activeTab === 'general' && (
            <div className="max-w-2xl bg-white border border-slate-200 shadow-sm rounded-xl p-6">
              <h2 className="text-lg font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">General Settings</h2>
              
              <div className="space-y-6">
                
                {settings.length === 0 ? (<div>No settings found.</div>) : null}
                {settings.map(setting => (
                  <div key={setting.key} className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-slate-700">{setting.description || setting.key}</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        defaultValue={setting.value}
                        onBlur={(e) => {
                          if (e.target.value !== setting.value) {
                            handleUpdateSetting(setting.key, e.target.value);
                          }
                        }}
                        className="flex-1 px-4 py-2 border border-slate-300 rounded focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none font-medium"
                      />
                      <button className="px-4 py-2 bg-slate-100 text-slate-600 font-bold rounded border border-slate-300 hover:bg-slate-200">
                        <Save size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'systems' && (
            <div className="max-w-3xl bg-white border border-slate-200 shadow-sm rounded-xl p-6">
              <h2 className="text-lg font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">Manage Terminals</h2>
              
              <div className="flex gap-3 mb-8">
                <input 
                  type="text"
                  placeholder="Terminal Name (e.g., PC-05)"
                  value={newSystemName}
                  onChange={(e) => setNewSystemName(e.target.value)}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded focus:border-red-500 outline-none"
                />
                <button 
                  onClick={handleAddSystem}
                  className="bg-red-600 text-white px-6 py-2 rounded font-bold flex items-center gap-2 hover:bg-red-700"
                >
                  <Plus size={16} /> Add Terminal
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {systems.map(sys => (
                  <div key={sys.id} className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex justify-between items-center group">
                    <div>
                      <h3 className="font-bold text-slate-800">{sys.name}</h3>
                      <span className="text-[10px] font-bold text-slate-500">{sys.status}</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteSystem(sys.id)}
                      className="text-red-400 hover:text-red-600 p-2 bg-white rounded shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'services' && (
            <div className="max-w-4xl bg-white border border-slate-200 shadow-sm rounded-xl p-6">
              <h2 className="text-lg font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">Manage Direct Services</h2>
              
              <div className="flex gap-3 mb-8 items-end bg-slate-50 p-4 border border-slate-200 rounded-lg">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Service Name</label>
                  <input 
                    type="text"
                    value={newService.name}
                    onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded focus:border-red-500 outline-none"
                  />
                </div>
                <div className="w-48">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Type</label>
                  <select 
                    value={newService.type}
                    onChange={(e) => setNewService({ ...newService, type: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded outline-none"
                  >
                    <option value="PRINT">Print</option>
                    <option value="SCAN">Scan</option>
                    <option value="DOCUMENT">Document</option>
                    <option value="PHOTO">Photo</option>
                  </select>
                </div>
                <div className="w-32">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Price ({currencySymbol})</label>
                  <input 
                    type="number"
                    value={newService.price}
                    onChange={(e) => setNewService({ ...newService, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded focus:border-red-500 outline-none"
                  />
                </div>
                <button 
                  onClick={handleAddService}
                  className="bg-red-600 text-white px-6 py-2 rounded font-bold flex items-center gap-2 hover:bg-red-700 h-[42px]"
                >
                  <Plus size={16} /> Add
                </button>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-slate-600 font-bold text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3">Service Name</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map(srv => (
                      <tr key={srv.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-800">{srv.name}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 bg-slate-200 text-slate-700 text-[10px] font-bold rounded">
                            {srv.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-700">{currencySymbol}{srv.price.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={() => handleDeleteService(srv.id)}
                            className="text-red-500 hover:text-red-700 bg-red-50 p-1.5 rounded"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
