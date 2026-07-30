import React, { useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Home, Tag, Package, FileText, Lock, Settings, HelpCircle,
  Search, ShoppingCart, RefreshCw, 
  PowerOff, RotateCcw, PieChart, FileSpreadsheet,
  Monitor, Printer, Scan, MousePointer2, LogOut
} from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'n':
            e.preventDefault();
            navigate('/services');
            toast.success('Shortcut: Add a Sale');
            break;
          case 'd':
            e.preventDefault();
            navigate('/dashboard');
            toast.success('Shortcut: Dashboard');
            break;
          case 'r':
            e.preventDefault();
            navigate('/reports/daily');
            toast.success('Shortcut: Reports');
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const currentDate = format(new Date(), 'EEE, dd/MM/yyyy');
  const currentTime = format(new Date(), 'hh:mm:ss a');


  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 font-sans text-slate-800 text-sm overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="flex bg-white border-b border-slate-300 shadow-sm px-6 py-2 items-center justify-between shrink-0">
        <div className="flex items-center gap-4 min-w-max">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-2">
            <img 
              src="/Cyberpark.png" 
              alt="CyberPark Logo" 
              className="h-16 sm:h-20 object-contain" 
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.target as HTMLElement;
                target.style.display = 'none';
                const fallback = target.nextElementSibling as HTMLElement;
                if (fallback) fallback.style.display = 'flex';
              }} 
            />
            {/* Fallback Logo if image fails to load */}
            <div className="hidden items-center gap-2 font-black text-2xl tracking-tighter text-blue-900" style={{ display: 'none' }}>
              <Monitor className="w-8 h-8 text-red-600" />
              <span>Cyber<span className="text-red-600">Park</span></span>
            </div>
          </div>
        </div>

        {/* Center Nav Icons */}
        <nav className="flex items-center gap-6">
          <NavItem to="/dashboard" icon={<Home className="w-6 h-6 text-red-700 fill-red-100" />} label="Home" />
          <NavItem to="/rate-plan" icon={<Tag className="w-6 h-6 text-slate-500 fill-slate-100" />} label="Rate Plan" />
          <NavItem to="/services" icon={<Package className="w-6 h-6 text-green-700 fill-green-100" />} label="Services" />
          <NavItem to="/reports/daily" icon={<FileText className="w-6 h-6 text-green-600" />} label="Reports" />
          <NavItem icon={<Lock className="w-6 h-6 text-slate-700" />} label="Lock Server" onClick={logout} />
          <NavItem to="/settings" icon={<Settings className="w-6 h-6 text-blue-600" />} label="Settings" />
          <NavItem to="#" icon={<HelpCircle className="w-6 h-6 text-orange-500" />} label="Help" />
        </nav>

        <div className="flex items-center gap-4">
          <div className="text-right text-[11px] text-slate-600 flex flex-col justify-center">
            <span>{currentDate}</span>
            <span>{currentTime}</span>
            <span className="font-bold text-slate-800">{user?.username || 'admin'}</span>
          </div>
          <button 
            onClick={logout}
            className="flex items-center gap-1 text-slate-500 hover:text-red-600 transition-colors p-2 rounded-full hover:bg-red-50"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-[180px] bg-slate-50 border-r border-slate-300 flex flex-col shrink-0 overflow-y-auto">
          <div className="flex flex-col py-2">
            <SidebarAction to="/dashboard" icon={<Home className="w-5 h-5 text-red-700 fill-red-100" />} label="Home" />
            <SidebarAction to="/rate-plan" icon={<Tag className="w-5 h-5 text-slate-500 fill-slate-100" />} label="Rate Plan" />
            <SidebarAction to="/services" icon={<Package className="w-5 h-5 text-green-700 fill-green-100" />} label="Services" />
            <SidebarAction to="/reports/daily" icon={<FileText className="w-5 h-5 text-green-600" />} label="Reports" />
            <SidebarAction icon={<Lock className="w-5 h-5 text-slate-700" />} label="Lock Server" onClick={logout} />
            <SidebarAction to="/settings" icon={<Settings className="w-5 h-5 text-blue-600" />} label="Settings" />
            <SidebarAction to="#" icon={<HelpCircle className="w-5 h-5 text-orange-500" />} label="Help" />
          </div>

          <div className="mt-auto p-3 border-t border-slate-300 space-y-2">
             <select className="w-full text-xs p-1 border border-slate-300 rounded bg-white">
                <option>Switch Employee</option>
             </select>
             <div className="relative">
               <input type="text" placeholder="Search Help" className="w-full text-xs p-1 pr-6 border border-slate-300 rounded bg-white italic" />
               <Search className="w-3 h-3 absolute right-2 top-1.5 text-slate-400" />
             </div>
             <div className="pt-2 text-[10px] text-slate-500">
               <p>Net Zone</p>
               <p>CITY-1234</p>
             </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 bg-white overflow-hidden flex flex-col relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavItem({ icon, label, to = "#", onClick }: { icon: React.ReactNode, label: string, to?: string, onClick?: () => void }) {
  const location = useLocation();
  const active = to !== "#" && (location.pathname === to || (to.startsWith('/reports') && location.pathname.startsWith('/reports')));
  
  if (onClick) {
    return (
      <button onClick={onClick} className={`flex flex-col items-center gap-1 p-2 min-w-[64px] rounded hover:bg-slate-100 ${active ? 'bg-slate-100' : ''}`}>
        {icon}
        <span className={`text-[10px] ${active ? 'text-green-700 font-bold' : 'text-slate-700'}`}>{label}</span>
      </button>
    );
  }

  return (
    <Link to={to} className={`flex flex-col items-center gap-1 p-2 min-w-[64px] rounded hover:bg-slate-100 ${active ? 'bg-slate-100' : ''}`}>
      {icon}
      <span className={`text-[10px] ${active ? 'text-green-700 font-bold' : 'text-slate-700'}`}>{label}</span>
    </Link>
  );
}

function SidebarAction({ icon, label, to = "#", onClick }: { icon: React.ReactNode, label: string, to?: string, onClick?: () => void }) {
  const location = useLocation();
  const active = to !== "#" && location.pathname === to;
  
  if (onClick) {
    return (
      <button onClick={onClick} className={`flex items-center gap-3 px-4 py-3 hover:bg-slate-200 text-left w-full transition-colors group ${active ? 'bg-slate-200 border-l-4 border-red-600' : 'border-l-4 border-transparent'}`}>
        <div className="group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <span className={`text-xs ${active ? 'font-bold text-red-700' : 'font-medium text-slate-700'}`}>{label}</span>
      </button>
    );
  }

  return (
    <Link to={to} className={`flex items-center gap-3 px-4 py-3 hover:bg-slate-200 text-left w-full transition-colors group ${active ? 'bg-slate-200 border-l-4 border-red-600' : 'border-l-4 border-transparent'}`}>
      <div className="group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <span className={`text-xs ${active ? 'font-bold text-red-700' : 'font-medium text-slate-700'}`}>{label}</span>
    </Link>
  );
}

