import { Monitor, User, Clock } from 'lucide-react';
import { TerminalIcon } from '../components/TerminalIcon';
import React, { useState, useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Terminal {
  id: number;
  name: string;
  status: 'AVAILABLE' | 'OCCUPIED';
  ipAddress: string;
  port: string;
}

interface Session {
  id: number;
  systemId: number;
  customerName: string | null;
  prepaidMinutes: number | null;
  startTime: string;
  endTime?: string;
  bwPrintCount: number;
  colorPrintCount: number;
  browsingCharge: number;
  printCharge: number;
  totalCharge: number;
}

interface EventLog {
  id: number;
  type: string;
  message: string;
  createdAt: string;
}

export default function Dashboard() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const { currencySymbol } = useSettings();

  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [closedSessions, setClosedSessions] = useState<Session[]>([]);
  const [eventLogs, setEventLogs] = useState<EventLog[]>([]);
  const [revenueData, setRevenueData] = useState<{date: string, revenue: number}[]>([]);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'terminal' | 'closed' | 'events'>('terminal');

  // Modal state
  const [showStartModal, setShowStartModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<number>(0);
  const [selectedTerminal, setSelectedTerminal] = useState<Terminal | null>(null);
  const [activeSessionToManage, setActiveSessionToManage] = useState<Session | null>(null);
  const [completedSessionData, setCompletedSessionData] = useState<Session | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [prepaidMinutes, setPrepaidMinutes] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI'>('CASH');
  const [processing, setProcessing] = useState(false);

  const [timeNow, setTimeNow] = useState(new Date());

  const fetchData = async () => {
    if (!token) return;
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const [systemsRes, sessionsRes, closedRes, eventsRes, revenueRes] = await Promise.all([
        fetch('/api/systems', { headers }),
        fetch('/api/sessions/active', { headers }),
        fetch('/api/sessions/closed', { headers }),
        fetch('/api/events', { headers }),
        fetch('/api/orders/revenue/daily?days=7', { headers })
      ]);
      if (systemsRes.ok) setTerminals(await systemsRes.json());
      if (sessionsRes.ok) setActiveSessions(await sessionsRes.json());
      if (closedRes.ok) setClosedSessions(await closedRes.json());
      if (eventsRes.ok) setEventLogs(await eventsRes.json());
      if (revenueRes.ok) setRevenueData(await revenueRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
    // Setup interval to re-fetch and update timers
    const interval = setInterval(() => {
      setTimeNow(new Date());
      fetchData();
    }, 10000);
    return () => clearInterval(interval);
  }, [token]);

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTerminal || !token) return;
    
    try {
      const res = await fetch('/api/sessions/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          systemId: selectedTerminal.id,
          customerName: customerName || null,
          prepaidMinutes: prepaidMinutes ? Number(prepaidMinutes) : null
        })
      });
      if (res.ok) {
        setShowStartModal(false);
        setCustomerName('');
        setPrepaidMinutes('');
        setSelectedTerminal(null);
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowStartModal(false);
        setShowManageModal(false);
        setShowTransferModal(false);
        if (showCheckoutModal) {
          setShowCheckoutModal(false);
          setCompletedSessionData(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCheckoutModal]);

  const handleUpdatePrintCount = async (type: 'bw' | 'color', delta: number) => {
    if (!activeSessionToManage || !token) return;
    const newBw = type === 'bw' ? Math.max(0, activeSessionToManage.bwPrintCount + delta) : activeSessionToManage.bwPrintCount;
    const newColor = type === 'color' ? Math.max(0, activeSessionToManage.colorPrintCount + delta) : activeSessionToManage.colorPrintCount;
    
    try {
      const res = await fetch(`/api/sessions/${activeSessionToManage.id}/prints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bwPrintCount: newBw, colorPrintCount: newColor })
      });
      if (res.ok) {
        const updated = await res.json();
        setActiveSessionToManage(updated);
        fetchData(); // Refresh background data too
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleTransferSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSessionToManage || !transferTargetId || !token) return;
    setProcessing(true);
    try {
      const res = await fetch(`/api/sessions/${activeSessionToManage.id}/transfer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ targetSystemId: transferTargetId })
      });
      if (res.ok) {
        setShowTransferModal(false);
        setShowManageModal(false);
        setActiveSessionToManage(null);
        setTransferTargetId(0);
        fetchData();
        toast.success('Session transferred successfully');
      } else {
        const error = await res.json();
        toast.error(`Transfer failed: ${error.message}`);
      }
    } catch (e) {
      console.error(e);
      toast.error('Transfer failed due to a network error.');
    } finally {
      setProcessing(false);
    }
  };

  const handleEndSession = async () => {
    if (!activeSessionToManage || !token) return;
    try {
      const res = await fetch(`/api/sessions/${activeSessionToManage.id}/preview-bill`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const previewSession = await res.json();
        setCompletedSessionData(previewSession);
        setShowManageModal(false);
        // Do NOT set activeSessionToManage to null yet, we need it to actually end the session
        setShowCheckoutModal(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSessionCheckout = async () => {
    if (!completedSessionData || !token || !activeSessionToManage) return;
    setProcessing(true);
    try {
      // 1. Actually end the session now
      const endRes = await fetch(`/api/sessions/${activeSessionToManage.id}/end`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!endRes.ok) throw new Error('Failed to end session');
      const finalSessionData = await endRes.json();

      // 2. Create the order
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          type: 'BROWSING',
          sessionId: finalSessionData.id,
          totalAmount: finalSessionData.totalCharge,
          discountAmount: 0,
          finalAmount: finalSessionData.totalCharge
        })
      });

      if (!orderRes.ok) throw new Error('Order creation failed');
      const order = await orderRes.json();

      // 3. Process the payment
      const payRes = await fetch(`/api/orders/${order.id}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ paymentMethod })
      });

      if (!payRes.ok) throw new Error('Payment failed');

      toast.success('Payment Successful & Bill Printed!');
      setShowCheckoutModal(false);
      setCompletedSessionData(null);
      setActiveSessionToManage(null);
      setSelectedTerminal(null);
      fetchData();
    } catch (e) {
      console.error(e);
      toast.error('Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  const getDurationString = (startTimeIso: string) => {
    const start = new Date(startTimeIso);
    const diffMins = Math.floor((timeNow.getTime() - start.getTime()) / 60000);
    const h = Math.floor(diffMins / 60).toString().padStart(2, '0');
    const m = (diffMins % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  // Combine data
  const terminalData = terminals.map(t => {
    const session = activeSessions.find(s => s.systemId === t.id);
    let isTimeUp = false;
    let timeRemaining = null;
    if (session && session.prepaidMinutes) {
      const elapsedMins = Math.floor((timeNow.getTime() - new Date(session.startTime).getTime()) / 60000);
      if (elapsedMins >= session.prepaidMinutes) {
        isTimeUp = true;
      }
      timeRemaining = Math.max(0, session.prepaidMinutes - elapsedMins);
    }
    
    return {
      id: t.id,
      sysName: t.name,
      status: t.status,
      customerName: session?.customerName || '',
      type: session ? 'User' : '',
      usage: session ? session.browsingCharge.toFixed(2) : '',
      products: session ? session.printCharge.toFixed(2) : '',
      total: session ? session.totalCharge.toFixed(2) : '',
      timeIn: session ? new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
      duration: session ? getDurationString(session.startTime) : '',
      sessionId: session?.id,
      isTimeUp,
      timeRemaining
    };
  });

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-white pr-6 relative animate-pulse">
        <div className="bg-[#689f38] opacity-50 h-8 shadow shrink-0"></div>
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="h-32 bg-slate-200 rounded-lg shadow border border-slate-100 flex flex-col justify-between p-4">
                <div className="w-20 h-4 bg-slate-300 rounded mb-2"></div>
                <div className="w-full h-8 bg-slate-300 rounded"></div>
              </div>
            ))}
          </div>
          <div className="h-10 bg-slate-200 w-full border-b border-orange-500 flex gap-2"></div>
          <div className="h-64 bg-slate-100 w-full mt-2 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white pr-6 relative">
      {/* Top Status Bar */}
      <div className="bg-[#689f38] text-white px-4 py-1.5 font-bold text-sm shadow flex justify-between items-center shrink-0">
        <span>Auto Close Session is Off</span>
        <select className="text-black text-xs px-2 py-0.5 border border-slate-300 rounded shadow-sm outline-none">
          <option>Icon View</option>
          <option>List View</option>
        </select>
      </div>

      {/* Terminals Grid Area */}
      <div className="flex-1 p-6 overflow-y-auto bg-white flex flex-wrap gap-8 content-start">
        {terminalData.map((term) => (
          <div 
            key={term.id} 
            className="flex flex-col items-center gap-1 cursor-pointer w-24 group"
            onClick={() => {
              if (term.status === 'AVAILABLE') {
                setSelectedTerminal(terminals.find(t => t.id === term.id) || null);
                setShowStartModal(true);
              } else {
                const session = activeSessions.find(s => s.systemId === term.id);
                if (session) {
                  setSelectedTerminal(terminals.find(t => t.id === term.id) || null);
                  setActiveSessionToManage(session);
                  setShowManageModal(true);
                }
              }
            }}
          >
            <div className="relative transform hover:scale-105 transition-transform duration-200">
              <TerminalIcon status={term.status as 'AVAILABLE' | 'OCCUPIED'} hasUser={!!term.customerName} isTimeUp={term.isTimeUp} />
            </div>
            <div className="text-[10px] text-center mt-2 leading-tight font-medium text-slate-800">
              {term.isTimeUp && (
                <div className="bg-red-600 text-white text-[9px] font-bold px-1 rounded-sm mb-1 animate-pulse">TIME UP</div>
              )}
              {term.customerName ? (
                <div className="text-center px-1">
                  <span className="block truncate max-w-[80px]" title={term.customerName}>{term.customerName}</span>
                  <span className="block text-slate-700">[{term.sysName}]</span>
                </div>
              ) : (
                <div className="text-center mt-3 px-1">
                  <span className="block text-slate-700">[{term.sysName}]</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Summary Bar */}
      <div className="bg-[#e8eaec] border-y border-slate-300 px-4 py-1.5 text-[11px] font-bold text-slate-700 shrink-0 flex gap-6 shadow-inner">
        <span>Terminals: {terminals.length}</span>
        <span className="border-l border-slate-400 pl-6">Connected: {terminals.length}</span>
        <span className="border-l border-slate-400 pl-6">Busy: {terminalData.filter(t => t.status === 'OCCUPIED').length}</span>
        <span className="border-l border-slate-400 pl-6">Idle: {terminalData.filter(t => t.status === 'AVAILABLE').length}</span>
      </div>

      {/* Action Buttons */}
      <div className="bg-white px-4 py-2 flex gap-2 border-b border-slate-300 shrink-0">
        <button className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 rounded text-[11px] text-slate-700 shadow-sm">
          Add User / Walk-in...
        </button>
        <button className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 rounded text-[11px] text-slate-700 shadow-sm">
          User Logout
        </button>
        <button className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 rounded text-[11px] text-slate-700 shadow-sm">
          View User Details...
        </button>
        <button className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 rounded text-[11px] text-slate-700 shadow-sm">
          View Invoice Details...
        </button>
        <button className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 rounded text-[11px] text-slate-700 shadow-sm">
          Set Session Time...
        </button>
      </div>

      {/* Tabular Data Pane */}
      <div className="h-64 bg-white flex flex-col shrink-0">
        {/* Tabs */}
        <div className="flex gap-1 px-4 pt-2 border-b border-orange-500 bg-slate-50">
          <div 
            onClick={() => setActiveTab('terminal')}
            className={`px-3 py-1 text-[11px] rounded-t cursor-pointer ${
              activeTab === 'terminal' 
                ? 'bg-white border-t border-l border-r border-orange-500 font-bold text-orange-600 shadow-[0_2px_0_0_white]' 
                : 'bg-[#e8eaec] border-t border-l border-r border-slate-300 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Terminal Information
          </div>
          <div 
            onClick={() => setActiveTab('closed')}
            className={`px-3 py-1 text-[11px] rounded-t cursor-pointer ${
              activeTab === 'closed' 
                ? 'bg-white border-t border-l border-r border-orange-500 font-bold text-orange-600 shadow-[0_2px_0_0_white]' 
                : 'bg-[#e8eaec] border-t border-l border-r border-slate-300 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Closed Sessions
          </div>
          <div 
            onClick={() => setActiveTab('events')}
            className={`px-3 py-1 text-[11px] rounded-t cursor-pointer ${
              activeTab === 'events' 
                ? 'bg-white border-t border-l border-r border-orange-500 font-bold text-orange-600 shadow-[0_2px_0_0_white]' 
                : 'bg-[#e8eaec] border-t border-l border-r border-slate-300 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Event Log
          </div>
          <div 
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1 text-[11px] rounded-t cursor-pointer ${
              activeTab === 'overview' 
                ? 'bg-white border-t border-l border-r border-orange-500 font-bold text-orange-600 shadow-[0_2px_0_0_white]' 
                : 'bg-[#e8eaec] border-t border-l border-r border-slate-300 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Overview
          </div>
        </div>
        
        {/* Table / Content */}
        <div className="flex-1 overflow-auto bg-white border-b border-slate-300">
          {activeTab === 'overview' && (
            <div className="p-6">
              <h3 className="text-sm font-bold text-slate-700 mb-4">Daily Revenue Trends (Past 7 Days)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{fontSize: 12}} />
                    <YAxis tick={{fontSize: 12}} tickFormatter={(value) => `${currencySymbol}${value}`} />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <Tooltip 
                      formatter={(value: number) => [`${currencySymbol}${value.toFixed(2)}`, 'Revenue']}
                      labelStyle={{color: '#64748b'}}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#ef4444" fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'terminal' && (
            <table className="w-full text-[11px] text-left border-collapse">
              <thead className="bg-[#e8eaec] sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Terminal Name</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Name</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Type</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Internet Usage (Rs.)</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Products / Services (Rs.)</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Total Amount (Rs.)</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Time Remaining</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Time In</th>
                  <th className="px-2 py-1.5 border-b border-slate-300 font-normal whitespace-nowrap">Duration (HH:MM)</th>
                </tr>
              </thead>
              <tbody>
                {terminalData.filter(t => t.status === 'OCCUPIED').map((term, i) => (
                  <tr key={term.id} className={i % 2 === 0 ? 'bg-[#e3f2fd]' : 'bg-white'}>
                    <td className="px-2 py-1 border-r border-slate-200">{term.sysName}</td>
                    <td className="px-2 py-1 border-r border-slate-200">{term.customerName || 'Walk-in'}</td>
                    <td className="px-2 py-1 border-r border-slate-200">{term.type}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right">{term.usage}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right">{term.products}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right">{term.total}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right">-</td>
                    <td className="px-2 py-1 border-r border-slate-200">{term.timeIn}</td>
                    <td className="px-2 py-1">{term.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'closed' && (
            <table className="w-full text-[11px] text-left border-collapse">
              <thead className="bg-[#e8eaec] sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">System ID</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Customer Name</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Browsing Charge</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Print Charge</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap text-right">Total Charge</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Start Time</th>
                  <th className="px-2 py-1.5 border-b border-slate-300 font-normal whitespace-nowrap">End Time</th>
                </tr>
              </thead>
              <tbody>
                {closedSessions.map((session, i) => (
                  <tr key={session.id} className={i % 2 === 0 ? 'bg-[#f8fafc]' : 'bg-white'}>
                    <td className="px-2 py-1 border-r border-slate-200 text-center">{session.systemId}</td>
                    <td className="px-2 py-1 border-r border-slate-200">{session.customerName || 'Walk-in'}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right">{currencySymbol}{session.browsingCharge.toFixed(2)}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right">{currencySymbol}{session.printCharge.toFixed(2)}</td>
                    <td className="px-2 py-1 border-r border-slate-200 text-right font-bold text-red-700">{currencySymbol}{session.totalCharge.toFixed(2)}</td>
                    <td className="px-2 py-1 border-r border-slate-200">{new Date(session.startTime).toLocaleString()}</td>
                    <td className="px-2 py-1">{session.endTime ? new Date(session.endTime).toLocaleString() : '-'}</td>
                  </tr>
                ))}
                {closedSessions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-4 text-center text-slate-400">No closed sessions found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'events' && (
            <table className="w-full text-[11px] text-left border-collapse">
              <thead className="bg-[#e8eaec] sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Timestamp</th>
                  <th className="px-2 py-1.5 border-b border-r border-slate-300 font-normal whitespace-nowrap">Type</th>
                  <th className="px-2 py-1.5 border-b border-slate-300 font-normal whitespace-nowrap">Event Description</th>
                </tr>
              </thead>
              <tbody>
                {eventLogs.map((log, i) => (
                  <tr key={log.id} className={i % 2 === 0 ? 'bg-[#f8fafc]' : 'bg-white'}>
                    <td className="px-2 py-1 border-r border-slate-200 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="px-2 py-1 border-r border-slate-200">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        log.type === 'INFO' ? 'bg-blue-100 text-blue-700' :
                        log.type === 'WARNING' ? 'bg-orange-100 text-orange-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {log.type}
                      </span>
                    </td>
                    <td className="px-2 py-1">{log.message}</td>
                  </tr>
                ))}
                {eventLogs.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-2 py-4 text-center text-slate-400">No events recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Start Session Modal */}
      {showStartModal && selectedTerminal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-96 overflow-hidden">
            <div className="bg-red-600 text-white px-4 py-3 flex justify-between items-center">
              <h3 className="font-bold text-sm">Start Session - {selectedTerminal.name}</h3>
              <button onClick={() => setShowStartModal(false)} className="text-white hover:text-red-200">✕</button>
            </div>
            <form onSubmit={handleStartSession} className="p-6">
              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name (Optional)</label>
                <input 
                  type="text" 
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-red-500" 
                  placeholder="Walk-in Customer"
                  autoFocus
                />
              </div>
              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-700 mb-1">Time Limit</label>
                <select
                  value={prepaidMinutes}
                  onChange={e => setPrepaidMinutes(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-red-500"
                >
                  <option value="">No Limit (Pay as you go)</option>
                  <option value="15">15 Minutes</option>
                  <option value="30">30 Minutes</option>
                  <option value="45">45 Minutes</option>
                  <option value="60">1 Hour</option>
                  <option value="90">1.5 Hours</option>
                  <option value="120">2 Hours</option>
                  <option value="180">3 Hours</option>
                  <option value="240">4 Hours</option>
                  <option value="300">5 Hours</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowStartModal(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded bg-slate-50 text-slate-700 font-bold text-xs hover:bg-slate-100">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-red-600 text-white rounded font-bold text-xs hover:bg-red-700">Start Timer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Session Modal */}
      {showManageModal && selectedTerminal && activeSessionToManage && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-96 overflow-hidden">
            <div className="bg-orange-500 text-white px-4 py-3 flex justify-between items-center">
              <h3 className="font-bold text-sm">Manage Session - {selectedTerminal.name}</h3>
              <button onClick={() => setShowManageModal(false)} className="text-white hover:text-orange-200">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-500 uppercase">Customer</span>
                <span className="text-sm font-bold text-slate-800">{activeSessionToManage.customerName || 'Walk-in Customer'}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-500 uppercase">Elapsed Time</span>
                <span className="text-lg font-black text-red-600">{getDurationString(activeSessionToManage.startTime)}</span>
              </div>
              {activeSessionToManage.prepaidMinutes && (
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">Time Limit</span>
                  <span className="text-sm font-bold text-slate-800">
                    {activeSessionToManage.prepaidMinutes} mins 
                    {(() => {
                      const elapsed = Math.floor((timeNow.getTime() - new Date(activeSessionToManage.startTime).getTime()) / 60000);
                      const rem = activeSessionToManage.prepaidMinutes - elapsed;
                      if (rem <= 0) {
                        return <span className="ml-2 text-red-600 animate-pulse">(Time Up!)</span>;
                      }
                      return <span className="ml-2 text-blue-600">({rem} mins left)</span>;
                    })()}
                  </span>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4 py-2">
                <div className="bg-slate-50 p-3 rounded border border-slate-200 text-center">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase mb-2">BW Prints</span>
                  <div className="flex items-center justify-between">
                    <button onClick={() => handleUpdatePrintCount('bw', -1)} className="w-6 h-6 bg-white border border-slate-300 rounded flex items-center justify-center hover:bg-slate-100">-</button>
                    <span className="font-bold">{activeSessionToManage.bwPrintCount}</span>
                    <button onClick={() => handleUpdatePrintCount('bw', 1)} className="w-6 h-6 bg-white border border-slate-300 rounded flex items-center justify-center hover:bg-slate-100">+</button>
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded border border-slate-200 text-center">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Color Prints</span>
                  <div className="flex items-center justify-between">
                    <button onClick={() => handleUpdatePrintCount('color', -1)} className="w-6 h-6 bg-white border border-slate-300 rounded flex items-center justify-center hover:bg-slate-100">-</button>
                    <span className="font-bold">{activeSessionToManage.colorPrintCount}</span>
                    <button onClick={() => handleUpdatePrintCount('color', 1)} className="w-6 h-6 bg-white border border-slate-300 rounded flex items-center justify-center hover:bg-slate-100">+</button>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button onClick={() => setShowTransferModal(true)} className="flex-1 px-4 py-2 border border-slate-300 rounded bg-slate-50 text-slate-700 font-bold text-xs hover:bg-slate-100">Transfer</button>
                <button onClick={handleEndSession} className="flex-1 px-4 py-2 bg-red-600 text-white rounded font-bold text-xs hover:bg-red-700">End Session & Bill</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Session Modal */}
      {showTransferModal && selectedTerminal && activeSessionToManage && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden">
            <div className="bg-red-600 px-4 py-3 flex justify-between items-center text-white">
              <h2 className="font-bold text-sm">Transfer Session</h2>
              <button onClick={() => { setShowTransferModal(false); setTransferTargetId(0); }} className="hover:text-red-200">✕</button>
            </div>
            
            <form onSubmit={handleTransferSession} className="p-6">
              <div className="mb-4">
                <p className="text-sm text-slate-600 mb-2">
                  Transfer customer <strong>{activeSessionToManage.customerName || 'Walk-in Customer'}</strong> from <strong>{selectedTerminal.name}</strong> to:
                </p>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Select Target Terminal</label>
                <select 
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(Number(e.target.value))}
                  required
                >
                  <option value={0} disabled>Select an available terminal</option>
                  {terminals.filter(t => t.status === 'AVAILABLE').map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                {terminals.filter(t => t.status === 'AVAILABLE').length === 0 && (
                  <p className="text-xs text-red-500 mt-2">No available terminals to transfer to.</p>
                )}
              </div>
              
              <div className="flex gap-2 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowTransferModal(false)} 
                  className="flex-1 px-4 py-2 border border-slate-300 rounded text-slate-700 font-bold text-sm hover:bg-slate-50"
                  disabled={processing}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded font-bold text-sm hover:bg-red-700 disabled:opacity-50"
                  disabled={processing || transferTargetId === 0}
                >
                  {processing ? 'Processing...' : 'Transfer Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckoutModal && completedSessionData && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden">
            <div className="bg-blue-600 px-4 py-3 flex justify-between items-center text-white">
              <h2 className="font-bold text-sm">Session Checkout</h2>
              <button onClick={() => { setShowCheckoutModal(false); setCompletedSessionData(null); }} className="hover:text-blue-200">✕</button>
            </div>
            
            <div className="p-6">
              <div className="bg-slate-50 border border-slate-200 rounded p-4 text-center mb-6">
                <span className="block text-xs font-bold text-slate-500 uppercase mb-1">Total to Pay</span>
                <span className="text-3xl font-black text-red-700">{currencySymbol}{completedSessionData.totalCharge.toFixed(2)}</span>
              </div>

              <div className="space-y-3 mb-6">
                <label className="block text-xs font-bold text-slate-700">Payment Method</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setPaymentMethod('CASH')}
                    className={`p-3 border rounded font-bold text-sm transition-all ${
                      paymentMethod === 'CASH' 
                      ? 'border-red-600 bg-red-50 text-red-700 shadow-sm' 
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    CASH
                  </button>
                  <button
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-3 border rounded font-bold text-sm transition-all ${
                      paymentMethod === 'UPI' 
                      ? 'border-red-600 bg-red-50 text-red-700 shadow-sm' 
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    UPI
                  </button>
                </div>
              </div>

              <button 
                onClick={handleSessionCheckout}
                disabled={processing}
                className="w-full bg-blue-600 text-white font-bold py-3 rounded shadow hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Confirm Payment & Print Bill'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
