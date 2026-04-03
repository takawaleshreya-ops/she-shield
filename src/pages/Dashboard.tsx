import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Users, 
  CheckCircle2, 
  MapPin, 
  ChevronRight, 
  Phone, 
  Plus,
  ShieldCheck,
  Home,
  Briefcase,
  Car
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip 
} from 'recharts';
import { motion } from 'motion/react';
import { useFirebase } from '../components/FirebaseProvider';
import { collection, query, where, onSnapshot, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { formatDistanceToNow } from 'date-fns';

const StatCard = ({ icon: Icon, label, value, color, onClick }: any) => (
  <motion.div 
    whileHover={{ y: -4 }}
    className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-4"
  >
    <div className="flex items-center justify-between">
      <div className={cn("p-3 rounded-2xl", color)}>
        <Icon size={24} />
      </div>
      <button onClick={onClick} className="text-slate-400 hover:text-indigo-600 transition-colors">
        <ChevronRight size={20} />
      </button>
    </div>
    <div>
      <p className="text-slate-500 font-medium text-sm">{label}</p>
      <p className="text-3xl font-bold text-slate-800 mt-1">{value}</p>
    </div>
  </motion.div>
);

const cn = (...classes: string[]) => classes.filter(Boolean).join(' ');

export default function Dashboard() {
  const { profile, user } = useFirebase();
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const [nearbyIncidents, setNearbyIncidents] = useState<any[]>([]);
  const [stats, setStats] = useState({
    activeAlerts: 0,
    contactsNotified: 0,
    safeCheckins: 12,
    nearbyIncidents: 0
  });

  useEffect(() => {
    if (!user) return;

    // Fetch recent alerts
    const qAlerts = query(
      collection(db, 'alerts'),
      orderBy('timestamp', 'desc'),
      limit(3)
    );
    const unsubscribeAlerts = onSnapshot(qAlerts, (snapshot) => {
      setRecentAlerts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setStats(prev => ({ ...prev, activeAlerts: snapshot.docs.filter(d => d.data().status === 'active').length }));
    });

    // Fetch nearby incidents
    const qIncidents = query(
      collection(db, 'incidents'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
    const unsubscribeIncidents = onSnapshot(qIncidents, (snapshot) => {
      setNearbyIncidents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setStats(prev => ({ ...prev, nearbyIncidents: snapshot.docs.length }));
    });

    setStats(prev => ({ ...prev, contactsNotified: profile?.emergencyContacts?.length || 0 }));

    return () => {
      unsubscribeAlerts();
      unsubscribeIncidents();
    };
  }, [user, profile]);

  const safetyData = [
    { name: 'Safe', value: 70, color: '#10b981' },
    { name: 'Moderate', value: 20, color: '#f59e0b' },
    { name: 'High Risk', value: 10, color: '#ef4444' },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={AlertTriangle} 
          label="Active Alerts" 
          value={stats.activeAlerts.toString().padStart(2, '0')} 
          color="bg-rose-50 text-rose-500" 
        />
        <StatCard 
          icon={Users} 
          label="Contacts Notified" 
          value={stats.contactsNotified.toString().padStart(2, '0')} 
          color="bg-indigo-50 text-indigo-500" 
        />
        <StatCard 
          icon={CheckCircle2} 
          label="Safe Check-Ins" 
          value={stats.safeCheckins.toString().padStart(2, '0')} 
          color="bg-emerald-50 text-emerald-500" 
        />
        <StatCard 
          icon={MapPin} 
          label="Nearby Incidents" 
          value={stats.nearbyIncidents.toString().padStart(2, '0')} 
          color="bg-amber-50 text-amber-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Alerts */}
        <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-slate-800">Recent Alerts</h3>
            <button className="text-indigo-600 text-sm font-bold hover:underline">View All</button>
          </div>
          <div className="space-y-4">
            {recentAlerts.length > 0 ? recentAlerts.map((alert) => (
              <div key={alert.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                <div>
                  <p className="font-bold text-slate-800 text-sm">{alert.status === 'active' ? 'SOS Triggered' : 'Alert Resolved'}</p>
                  <p className="text-xs text-slate-500">{formatDistanceToNow(new Date(alert.timestamp))} ago</p>
                </div>
                <button className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                  View
                </button>
              </div>
            )) : (
              <p className="text-slate-400 text-center py-8">No recent alerts</p>
            )}
          </div>

          <div className="mt-8">
            <h3 className="text-xl font-bold text-slate-800 mb-6">Quick Safety Tips</h3>
            <div className="space-y-3">
              <div className="p-4 bg-indigo-50 rounded-2xl flex items-center gap-4">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                  <ShieldCheck size={20} />
                </div>
                <p className="text-sm font-medium text-indigo-900">Stay Aware of Surroundings</p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-2xl flex items-center gap-4">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm">
                  <MapPin size={20} />
                </div>
                <p className="text-sm font-medium text-emerald-900">Use Well-Lit Safe Routes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Safety Status & Map */}
        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Safety Status Chart */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center min-h-[400px]">
              <h3 className="text-xl font-bold text-slate-800 mb-4">Safety Status</h3>
              <div className="h-48 w-full relative min-h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={safetyData}
                      cx="50%"
                      cy="100%"
                      startAngle={180}
                      endAngle={0}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {safetyData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
                  <p className="text-2xl font-bold text-slate-800">Moderate Risk</p>
                  <p className="text-sm text-slate-500">Stay Cautious</p>
                </div>
              </div>
              <div className="flex gap-4 mt-8 w-full">
                <button className="flex-1 p-4 bg-slate-50 rounded-2xl flex flex-col items-center gap-2 hover:bg-indigo-50 transition-colors">
                  <Home size={20} className="text-indigo-600" />
                  <span className="text-xs font-bold text-slate-600">Home</span>
                </button>
                <button className="flex-1 p-4 bg-slate-50 rounded-2xl flex flex-col items-center gap-2 hover:bg-indigo-50 transition-colors">
                  <Briefcase size={20} className="text-indigo-600" />
                  <span className="text-xs font-bold text-slate-600">Work</span>
                </button>
                <button className="flex-1 p-4 bg-slate-50 rounded-2xl flex flex-col items-center gap-2 hover:bg-indigo-50 transition-colors">
                  <Car size={20} className="text-indigo-600" />
                  <span className="text-xs font-bold text-slate-600">Travel</span>
                </button>
              </div>
            </div>

            {/* Nearby Incidents Map Placeholder */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-800">Nearby Incidents</h3>
                <button className="text-indigo-600 text-sm font-bold hover:underline">View Map</button>
              </div>
              <div className="aspect-square bg-slate-100 rounded-2xl relative overflow-hidden">
                <img 
                  src="https://picsum.photos/seed/map/400/400" 
                  alt="Map Placeholder" 
                  className="w-full h-full object-cover opacity-50"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white/90 backdrop-blur p-4 rounded-2xl shadow-xl text-center max-w-[80%]">
                    <MapPin className="text-rose-500 mx-auto mb-2" size={32} />
                    <p className="text-sm font-bold text-slate-800">2 Incidents Reported Nearby</p>
                    <p className="text-xs text-slate-500 mt-1">Within 1 mile from your location</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-800">Emergency Contacts</h3>
              <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2">
                <Plus size={18} /> Add Contact
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile?.emergencyContacts?.map((contact, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-indigo-600 shadow-sm">
                      <Users size={24} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{contact.name}</p>
                      <p className="text-sm text-slate-500">{contact.phone}</p>
                    </div>
                  </div>
                  <a href={`tel:${contact.phone}`} className="p-3 bg-white text-indigo-600 rounded-xl shadow-sm hover:bg-indigo-600 hover:text-white transition-all">
                    <Phone size={20} />
                  </a>
                </div>
              ))}
              {(!profile?.emergencyContacts || profile.emergencyContacts.length === 0) && (
                <p className="text-slate-400 text-center py-4 col-span-2">No emergency contacts added yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
