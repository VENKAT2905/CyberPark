import { useSettings } from '../context/SettingsContext';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { IndianRupee, CreditCard, Banknote, FileText } from 'lucide-react';

interface Payment {
  id: number;
  orderId: number;
  amount: number;
  method: string;
  invoiceNumber: string;
  paymentDate: string;
}

export default function DailyRegister() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const { currencySymbol } = useSettings();
  const [payments, setPayments] = useState<Payment[]>([]);

  const [startDate, setStartDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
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

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-slate-50 animate-pulse">
        <div className="bg-[#689f38] opacity-50 px-4 py-1.5 h-8 shadow shrink-0"></div>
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
      <div className="bg-[#689f38] text-white px-4 py-1.5 font-bold text-sm shadow flex justify-between items-center shrink-0">
        <span>Daily Register & Collections</span>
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
            <div className="bg-green-100 text-green-600 p-4 rounded-full">
              <IndianRupee size={32} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Total Collections</p>
              <h2 className="text-3xl font-black text-slate-800">{currencySymbol}{totalCollected.toFixed(2)}</h2>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-red-100 text-red-600 p-4 rounded-full">
              <CreditCard size={32} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">UPI / Online</p>
              <h2 className="text-3xl font-black text-slate-800">{currencySymbol}{upiCollected.toFixed(2)}</h2>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
            <div className="bg-amber-100 text-amber-600 p-4 rounded-full">
              <Banknote size={32} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Cash in Drawer</p>
              <h2 className="text-3xl font-black text-slate-800">{currencySymbol}{cashCollected.toFixed(2)}</h2>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white border border-slate-300 shadow-sm rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <FileText size={18} className="text-slate-500" />
            <h3 className="font-bold text-slate-800">Recent Transactions</h3>
          </div>
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="text-[11px] font-bold text-slate-700 bg-slate-100 uppercase border-b border-slate-300">
              <tr>
                <th className="px-4 py-3">Invoice No</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3 text-right">Amount (Rs)</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-slate-400">
                    No transactions yet for today.
                  </td>
                </tr>
              ) : (
                payments.map(payment => (
                  <tr key={payment.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{payment.invoiceNumber}</td>
                    <td className="px-4 py-3">{new Date(payment.paymentDate).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-[10px] font-bold rounded-full ${
                        payment.method === 'UPI' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {payment.method}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800">{currencySymbol}{payment.amount.toFixed(2)}</td>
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
