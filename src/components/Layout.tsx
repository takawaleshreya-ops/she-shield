import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Bell, 
  ShieldCheck, 
  Users, 
  FileText, 
  MessageSquare, 
  Settings, 
  LogOut,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import { auth } from '../firebase';
import { cn } from '../lib/utils';

const SidebarItem = ({ icon: Icon, label, to, active }: { icon: any, label: string, to: string, active: boolean }) => (
  <Link
    to={to}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
      active 
        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
        : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
    )}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </Link>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, user } = useFirebase();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <ShieldCheck size={24} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">SheShield</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/" active={location.pathname === '/'} />
          <SidebarItem icon={Bell} label="My Alerts" to="/alerts" active={location.pathname === '/alerts'} />
          <SidebarItem icon={CheckCircle2} label="Safe Check-in" to="/checkin" active={location.pathname === '/checkin'} />
          <SidebarItem icon={AlertCircle} label="Safety Tips" to="/tips" active={location.pathname === '/tips'} />
          <SidebarItem icon={Users} label="Emergency Contacts" to="/contacts" active={location.pathname === '/contacts'} />
          <SidebarItem icon={FileText} label="Report Incident" to="/report" active={location.pathname === '/report'} />
          <SidebarItem icon={MessageSquare} label="AI Chatbot" to="/chat" active={location.pathname === '/chat'} />
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-100 space-y-2">
          <Link to="/sos" className="flex items-center justify-center gap-2 w-full py-4 bg-rose-500 text-white rounded-2xl font-bold shadow-lg shadow-rose-200 hover:bg-rose-600 transition-all active:scale-95 mb-4">
            <AlertCircle size={20} />
            PANIC BUTTON
          </Link>
          
          <SidebarItem icon={Settings} label="Settings" to="/settings" active={location.pathname === '/settings'} />
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-600 w-full transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
              <LayoutDashboard size={20} />
            </div>
            <h2 className="text-xl font-semibold text-slate-800">
              {location.pathname === '/' ? 'Dashboard' : 
               location.pathname.slice(1).charAt(0).toUpperCase() + location.pathname.slice(2)}
            </h2>
          </div>

          <div className="flex items-center gap-6">
            <button className="relative p-2 text-slate-400 hover:text-indigo-600 transition-colors">
              <Bell size={22} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
            
            <div className="flex items-center gap-3 pl-6 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-800">{profile?.name || user?.email}</p>
                <p className="text-xs text-slate-500 capitalize">{profile?.role || 'User'}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-indigo-100 border-2 border-white shadow-sm overflow-hidden">
                <img 
                  src={profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid}`} 
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
