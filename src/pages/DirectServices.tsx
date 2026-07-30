import { useSettings } from '../context/SettingsContext';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { 
  ShoppingCart, FileText, Plus, Minus, Trash2,
  Printer, Palette, MessageCircle, Mail, Scan,
  Camera, CreditCard, Book
} from 'lucide-react';

interface Service {
  id: number;
  name: string;
  type: string;
  price: number;
}

interface CartItem {
  serviceId: number;
  name: string;
  price: number;
  quantity: number;
}

export default function DirectServices() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const { currencySymbol } = useSettings();
  const [services, setServices] = useState<Service[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  
  useEffect(() => {
    const fetchServices = async () => {
      if (!token) return;
      try {
        const res = await fetch('/api/services', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setServices(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, [token]);

  const [docModalService, setDocModalService] = useState<Service | null>(null);
  const [docBwPages, setDocBwPages] = useState(0);
  const [docColorPages, setDocColorPages] = useState(0);

  const handleServiceClick = (service: Service) => {
    if (service.name === 'WhatsApp Print' || service.name === 'Email Print') {
      setDocModalService(service);
      setDocBwPages(0);
      setDocColorPages(0);
    } else {
      addToCart(service);
    }
  };

  const addToCart = (service: Service, quantity: number = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.serviceId === service.id);
      if (existing) {
        return prev.map(item => 
          item.serviceId === service.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { serviceId: service.id, name: service.name, price: service.price, quantity }];
    });
  };

  const handleAddDocService = () => {
    if (docModalService) {
      addToCart(docModalService, 1);
      if (docBwPages > 0) {
        const bw = services.find(s => s.name === 'BW Print');
        if (bw) addToCart(bw, docBwPages);
      }
      if (docColorPages > 0) {
        const color = services.find(s => s.name === 'Color Print');
        if (color) addToCart(color, docColorPages);
      }
    }
    setDocModalService(null);
  };

  const updateQuantity = (serviceId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.serviceId === serviceId) {
        const newQ = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQ };
      }
      return item;
    }));
  };

  const removeItem = (serviceId: number) => {
    setCart(prev => prev.filter(item => item.serviceId !== serviceId));
  };

  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI'>('CASH');

  const total = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleGenerateBill = () => {
    if (cart.length === 0) return;
    setShowCheckoutModal(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (showCheckoutModal) {
          handleCheckout();
        } else if (cart.length > 0) {
          handleGenerateBill();
        }
      }
      if (e.key === 'Escape') {
        setShowCheckoutModal(false);
        setDocModalService(null);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, showCheckoutModal]);

  const handleCheckout = async () => {
    if (cart.length === 0 || !token) return;
    setProcessing(true);
    try {
      // 1. Create Order
      const items = cart.map(item => ({
        serviceId: item.serviceId,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity
      }));
      
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          type: 'DIRECT_SERVICE',
          totalAmount: total,
          discountAmount: 0,
          finalAmount: total,
          items
        })
      });
      
      if (!orderRes.ok) throw new Error('Order creation failed');
      const order = await orderRes.json();
      
      // 2. Pay Order
      const payRes = await fetch(`/api/orders/${order.id}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ paymentMethod })
      });
      
      if (!payRes.ok) throw new Error('Payment processing failed');
      
      toast.success('Payment Successful!');
      setCart([]);
      setShowCheckoutModal(false);
    } catch (e) {
      console.error(e);
      toast.error('Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  const getServiceIcon = (name: string) => {
    const lowerName = name.toLowerCase();
    let Icon = FileText;
    let colorClass = 'text-slate-400';
    let fillClass = '';
    
    if (lowerName.includes('bw print')) {
      Icon = Printer;
      colorClass = 'text-slate-600';
      fillClass = 'fill-slate-200';
    } else if (lowerName.includes('color print')) {
      Icon = Palette;
      colorClass = 'text-pink-500';
      fillClass = 'fill-pink-100';
    } else if (lowerName.includes('whatsapp')) {
      Icon = MessageCircle;
      colorClass = 'text-green-500';
      fillClass = 'fill-green-100';
    } else if (lowerName.includes('email')) {
      Icon = Mail;
      colorClass = 'text-blue-500';
      fillClass = 'fill-blue-100';
    } else if (lowerName.includes('scanning')) {
      Icon = Scan;
      colorClass = 'text-purple-500';
    } else if (lowerName.includes('passport')) {
      Icon = Camera;
      colorClass = 'text-red-500';
      fillClass = 'fill-red-100';
    } else if (lowerName.includes('pvc')) {
      Icon = CreditCard;
      colorClass = 'text-amber-500';
      fillClass = 'fill-amber-100';
    } else if (lowerName.includes('spiral')) {
      Icon = Book;
      colorClass = 'text-teal-500';
      fillClass = 'fill-teal-100';
    }

    return <Icon className={`w-8 h-8 ${colorClass} ${fillClass} opacity-90 group-hover:scale-110 transition-transform`} />;
  };

  if (loading) {
    return (
      <div className="flex h-full bg-white relative animate-pulse">
        <div className="flex-1 flex flex-col h-full">
          <div className="bg-[#689f38] opacity-50 h-8 shadow shrink-0"></div>
          <div className="flex-1 p-6 overflow-y-auto">
             <div className="w-1/4 h-8 bg-slate-200 rounded mb-4"></div>
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
               {[1,2,3,4,5,6,7,8,9,10].map(i => (
                 <div key={i} className="h-28 bg-slate-100 rounded-xl shadow-sm border border-slate-200 p-4"></div>
               ))}
             </div>
          </div>
        </div>
        <div className="w-80 bg-slate-50 border-l border-slate-300 flex flex-col shrink-0 relative shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)]">
           <div className="h-14 bg-slate-200 w-full mb-4"></div>
           <div className="flex-1 px-4 flex flex-col gap-4">
             {[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded w-full"></div>)}
           </div>
           <div className="h-32 bg-slate-200 w-full mt-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-white relative">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full">
        {/* Top Status Bar */}
        <div className="bg-[#689f38] text-white px-4 py-1.5 font-bold text-sm shadow flex justify-between items-center shrink-0">
          <span>Direct Services Sales</span>
          <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>

        {/* Services Grid */}
        <div className="flex-1 p-6 overflow-y-auto bg-white flex flex-wrap gap-6 content-start">
          {services.map(service => (
            <div 
              key={service.id}
              onClick={() => handleServiceClick(service)}
              className="w-[120px] h-[100px] border-2 border-slate-300 rounded-lg cursor-pointer flex flex-col overflow-hidden shadow-sm hover:shadow-md hover:border-blue-400 bg-white transition-all active:scale-[0.98] group"
            >
              <div className="text-center font-bold text-xs py-1 text-white bg-slate-600 group-hover:bg-blue-600 transition-colors">
                {service.name.length > 15 ? service.name.substring(0, 15) + '...' : service.name}
              </div>
              <div className="flex-1 flex flex-col items-center justify-center gap-1">
                {getServiceIcon(service.name)}
                <span className="text-red-700 font-bold text-xs">{currencySymbol}{service.price.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
        
        {/* Summary Bar */}
        <div className="bg-[#e8eaec] border-y border-slate-300 px-4 py-1.5 text-[11px] font-bold text-slate-700 shrink-0 flex gap-6 shadow-inner">
          <span>Available Services: {services.length}</span>
          <span className="border-l border-slate-400 pl-6 text-red-700">Items in Cart: {cart.reduce((a, b) => a + b.quantity, 0)}</span>
        </div>
      </div>

      {/* Cart Panel (Right Side) */}
      <div className="w-80 bg-[#f4f5f7] border-l border-slate-300 flex flex-col h-full shadow-lg z-10 shrink-0">
        <div className="bg-slate-700 text-white p-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 font-bold text-sm">
            <ShoppingCart size={16} />
            <span>Current Order</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart size={48} className="mb-4 opacity-20" />
              <p className="text-xs">Cart is empty</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.serviceId} className="bg-white border border-slate-300 rounded p-2 shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-slate-800 text-xs">{item.name}</span>
                  <button 
                    onClick={() => removeItem(item.serviceId)}
                    className="text-red-400 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center border border-slate-300 rounded bg-slate-50 overflow-hidden">
                    <button 
                      onClick={() => updateQuantity(item.serviceId, -1)}
                      className="px-1.5 py-0.5 hover:bg-slate-200 text-slate-600"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="px-2 font-bold text-xs min-w-[1.5rem] text-center border-x border-slate-200">
                      {item.quantity}
                    </span>
                    <button 
                      onClick={() => updateQuantity(item.serviceId, 1)}
                      className="px-1.5 py-0.5 hover:bg-slate-200 text-slate-600"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <span className="font-bold text-slate-800 text-xs">
                    {currencySymbol}{(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Total & Checkout */}
        <div className="bg-white p-4 border-t border-slate-300 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-slate-600 text-xs">Total Amount:</span>
            <span className="text-lg font-black text-red-700">{currencySymbol}{total.toFixed(2)}</span>
          </div>
          <button 
            onClick={handleGenerateBill}
            disabled={cart.length === 0}
            className="w-full bg-blue-600 text-white font-bold py-2 rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 active:scale-[0.98] transition-all text-sm"
          >
            Generate Bill
          </button>
        </div>
      </div>

      {showCheckoutModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden">
            <div className="bg-blue-600 px-4 py-3 flex justify-between items-center text-white">
              <h2 className="font-bold text-sm">Checkout</h2>
              <button onClick={() => setShowCheckoutModal(false)} className="hover:text-blue-200">✕</button>
            </div>
            
            <div className="p-6">
              <div className="bg-slate-50 border border-slate-200 rounded p-4 text-center mb-6">
                <span className="block text-xs font-bold text-slate-500 uppercase mb-1">Total to Pay</span>
                <span className="text-3xl font-black text-red-700">{currencySymbol}{total.toFixed(2)}</span>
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
                onClick={handleCheckout}
                disabled={processing}
                className="w-full bg-blue-600 text-white font-bold py-3 rounded shadow hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Confirm Payment & Print Bill'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Print Modal */}
      {docModalService && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden">
            <div className="bg-blue-600 px-4 py-3 flex justify-between items-center text-white">
              <h2 className="font-bold text-sm">Configure {docModalService.name}</h2>
              <button onClick={() => setDocModalService(null)} className="hover:text-blue-200">✕</button>
            </div>
            
            <div className="p-6">
              <div className="bg-blue-50 border border-blue-200 rounded p-4 mb-6">
                <span className="block text-xs font-bold text-blue-800 mb-1">System Base Charge</span>
                <span className="text-xl font-black text-blue-700">{currencySymbol}{docModalService.price.toFixed(2)}</span>
                <span className="block text-xs text-blue-600 mt-1">Applied once for this service</span>
              </div>

              <div className="space-y-4 mb-8">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">B&W Pages ({currencySymbol}3 each)</label>
                  <input 
                    type="number" 
                    min="0"
                    value={docBwPages}
                    onChange={(e) => setDocBwPages(parseInt(e.target.value) || 0)}
                    className="w-full border border-slate-300 rounded px-3 py-2 outline-none focus:border-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Color Pages ({currencySymbol}20 each)</label>
                  <input 
                    type="number" 
                    min="0"
                    value={docColorPages}
                    onChange={(e) => setDocColorPages(parseInt(e.target.value) || 0)}
                    className="w-full border border-slate-300 rounded px-3 py-2 outline-none focus:border-blue-500 font-medium"
                  />
                </div>
              </div>

              <button 
                onClick={handleAddDocService}
                className="w-full bg-blue-600 text-white font-bold py-3 rounded shadow hover:bg-blue-700 transition-all active:scale-[0.98]"
              >
                Add to Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
