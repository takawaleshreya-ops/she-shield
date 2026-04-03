import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc } from 'firebase/firestore';
import { useFirebase } from '../components/FirebaseProvider';
import { db } from '../firebase';
import { User, Phone, Shield, Plus, X, MapPin, Camera } from 'lucide-react';
import { motion } from 'motion/react';

export default function ProfileSetup() {
  const { user, profile } = useFirebase();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [contacts, setContacts] = useState<{ name: string; phone: string }[]>([
    { name: '', phone: '' }
  ]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'info' | 'permissions'>('permissions');

  useEffect(() => {
    if (profile) {
      navigate('/');
    }
  }, [profile, navigate]);

  const addContact = () => setContacts([...contacts, { name: '', phone: '' }]);
  const removeContact = (index: number) => setContacts(contacts.filter((_, i) => i !== index));
  
  const updateContact = (index: number, field: 'name' | 'phone', value: string) => {
    const newContacts = [...contacts];
    newContacts[index][field] = value;
    setContacts(newContacts);
  };

  const requestPermissions = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(resolve, resolve);
      });
      setStep('info');
    } catch (err) {
      console.error("Permission denied:", err);
      setStep('info'); // Continue anyway for demo
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name,
        phone,
        email: user.email || '',
        photoURL: user.photoURL || '',
        role: 'user',
        emergencyContacts: contacts.filter(c => c.name && c.phone),
        createdAt: new Date().toISOString(),
      });
      navigate('/');
    } catch (error) {
      console.error("Profile setup failed:", error);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'permissions') {
    return (
      <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 text-center"
        >
          <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mx-auto mb-6">
            <Shield size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-4">Safety Permissions</h2>
          <p className="text-slate-500 mb-8">To ensure SheShield works instantly during an emergency, we need access to your location, camera, and microphone.</p>
          
          <div className="space-y-4 mb-8 text-left">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                <MapPin size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">Location Access</p>
                <p className="text-xs text-slate-500">Share live GPS with family</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                <Camera size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">Camera & Mic</p>
                <p className="text-xs text-slate-500">Record evidence during SOS</p>
              </div>
            </div>
          </div>

          <button
            onClick={requestPermissions}
            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all active:scale-95"
          >
            Grant All Permissions
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden"
      >
        <div className="bg-indigo-600 p-8 text-white">
          <h1 className="text-3xl font-bold">Complete Your Profile</h1>
          <p className="text-indigo-100 mt-2">Help us protect you by providing your emergency details.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Full Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="text"
                  required
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="tel"
                  required
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Shield size={20} className="text-indigo-600" />
                Emergency Contacts
              </h3>
              <button 
                type="button" 
                onClick={addContact}
                className="text-indigo-600 text-sm font-bold flex items-center gap-1 hover:bg-indigo-50 px-3 py-1 rounded-lg transition-all"
              >
                <Plus size={16} /> Add Contact
              </button>
            </div>
            
            <div className="space-y-4">
              {contacts.map((contact, index) => (
                <div key={index} className="flex gap-4 items-start bg-slate-50 p-4 rounded-2xl relative group">
                  <div className="flex-1 space-y-4">
                    <input
                      type="text"
                      placeholder="Contact Name"
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                      value={contact.name}
                      onChange={(e) => updateContact(index, 'name', e.target.value)}
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                      value={contact.phone}
                      onChange={(e) => updateContact(index, 'phone', e.target.value)}
                    />
                  </div>
                  {contacts.length > 1 && (
                    <button 
                      type="button" 
                      onClick={() => removeContact(index)}
                      className="p-2 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              'Save & Continue'
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
