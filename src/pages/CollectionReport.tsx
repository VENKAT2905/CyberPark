import React, { useState, useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { IndianRupee, Calendar, TrendingUp, Filter } from 'lucide-react';

interface Payment {
  id: number;
  orderId: number;
  amount: number;
  method: string;
  invoiceNumber: string;
  paymentDate: string;
}

export default function CollectionReport() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const { currencySymbol } = useSettings();
  const [payments, setPayments] = useState<Payment[]>([]);
  
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1); // Default to first of month
    return d.toISOString().split('T')[0];
  });
  
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  useEffect(() => {
    const fetchPayments = async () => {
      if (!token) return;
      try {
        const res = await fetch('/api/orders/payments', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const allPayments: Payment[] = await res.json();
          // Filter by selected date range
          const filtered = allPayments.filter(p => {
            const dateStr = p.paymentDate.split('T')[0].split(' ')[0]; // Handle sqlite format safely
            return dateStr >= startDate && dateStr <= endDate;
          });
          setPayments(filtered);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, [token, startDate, endDate]);

  const totalCollected = payments.reduce((acc, p) => acc + p.amount, 0);
  const upiCollected = payments.filter(p => p.method === 'UPI').reduce((acc, p) => acc + p.amount, 0);
  const cashCollected = payments.filter(p => p.method === 'CASH').reduce((acc, p) => acc + p.amount, 0);

  type DailySummary = { date: string, amount: number, upi: number, cash: number };
  const dailyData = payments.reduce((acc, p) => {
    const dateStr = new Date(p.paymentDate).toLocaleDateString();
    if (!acc[dateStr]) acc[dateStr] = { date: dateStr, amount: 0, upi: 0, cash: 0 };
    acc[dateStr].amount += p.amount;
    if (p.method === 'UPI') acc[dateStr].upi += p.amount;
    if (p.method === 'CASH') acc[dateStr].cash += p.amount;
    return acc;
  }, {} as Record<string, DailySummary>);
  
  const dailyArray = (Object.values(dailyData) as DailySummary[]).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-slate-50 animate-pulse">
        <div className="bg-red-700 opacity-50 px-4 py-1.5 h-8 shadow shrink-0"></div>
        <div className="p-6 flex-1">
          <div className="grid grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 h-28"></div>
            ))}
          </div>
          <div className="bg-white border border-slate-300 shadow-sm rounded-lg h-64"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-red-700 text-white px-4 py-1.5 font-bold text-sm shadow flex justify-between items-center shrink-0">
        <span>Collection Report</span>
        <div className="flex gap-2 items-center">
          <span className="text-xs">From:</span>
          <input 
            type="date"
            value={startDate} 
            onChange={e => setStartDate(e.target.value)}
            className="text-xs text-slate-800 px-2 py-0.5 rounded border-none outline-none"
          />
          <span className="text-xs ml-2">To:</span>
          <input 
            type="date"
            value={endDate} 
            onChange={e => setEndDate(e.target.value)}
            className="text-xs text-slate-800 px-2 py-0.5 rounded border-none outline-none"
          />
        </div>
      </div>

      <div className="p-6 overflow-y-auto flex-1">
        {/* Metric Cards */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-red-100 text-red-600 p-4 rounded-full">
              <IndianRupee size={32} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Total Revenue</p>
              <h2 className="text-3xl font-black text-slate-800">{currencySymbol}{totalCollected.toFixed(2)}</h2>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-blue-100 text-blue-600 p-4 rounded-full">
              <TrendingUp size={32} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">UPI / Online</p>
              <h2 className="text-3xl font-black text-slate-800">{currencySymbol}{upiCollected.toFixed(2)}</h2>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-green-100 text-green-600 p-4 rounded-full">
              <Calendar size={32} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Cash Collections</p>
              <h2 className="text-3xl font-black text-slate-800">{currencySymbol}{cashCollected.toFixed(2)}</h2>
            </div>
          </div>
        </div>

        {/* Daily Summary Table */}
        <div className="bg-white border border-slate-300 shadow-sm rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <Filter size={18} className="text-slate-500" />
            <h3 className="font-bold text-slate-800">Daily Breakdown ({startDate} to {endDate})</h3>
          </div>
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="text-[11px] font-bold text-slate-700 bg-slate-100 uppercase border-b border-slate-300">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">UPI Collections</th>
                <th className="px-4 py-3 text-right">Cash Collections</th>
                <th className="px-4 py-3 text-right">Total Revenue (Rs)</th>
              </tr>
            </thead>
            <tbody>
              {dailyArray.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-slate-400">
                    No transactions found for this month.
                  </td>
                </tr>
              ) : (
                dailyArray.map(day => (
                  <tr key={day.date} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-800">{day.date}</td>
                    <td className="px-4 py-3 text-right">{currencySymbol}{day.upi.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">{currencySymbol}{day.cash.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-black text-red-700">{currencySymbol}{day.amount.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
