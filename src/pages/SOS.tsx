import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertCircle, 
  Mic, 
  Video, 
  MapPin, 
  Phone, 
  X, 
  ShieldAlert,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { useFirebase } from '../components/FirebaseProvider';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';

export default function SOS() {
  const { profile, user } = useFirebase();
  const [isTriggered, setIsTriggered] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [status, setStatus] = useState<'idle' | 'counting' | 'active' | 'sent'>('idle');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (status === 'counting') {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            triggerSOS();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [status]);

  const startCountdown = () => {
    setCountdown(3);
    setStatus('counting');
  };

  const cancelSOS = () => {
    setStatus('idle');
    setCountdown(3);
    stopRecording();
  };

  const triggerSOS = async () => {
    setStatus('active');
    
    // 1. Get Location
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => console.error("Location error:", err),
      { enableHighAccuracy: true }
    );

    // 2. Start Discreet Background Audio Recording
    try {
      // We request only audio for a more discreet feel, though browser will still show mic icon
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await uploadEvidence(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Record for 2 minutes (120000ms)
      setTimeout(() => {
        if (mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      }, 120000);

      // Immediately send the initial alert
      await sendAlert();

    } catch (err) {
      console.error("Media error:", err);
      await sendAlert(); // Send alert even if recording fails
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
  };

  const uploadEvidence = async (blob: Blob) => {
    if (!user) return;
    const fileRef = ref(storage, `evidence/${user.uid}/${Date.now()}.webm`);
    await uploadBytes(fileRef, blob);
    return await getDownloadURL(fileRef);
  };

  const sendAlert = async () => {
    if (!user) return;
    
    try {
      await addDoc(collection(db, 'alerts'), {
        uid: user.uid,
        userName: profile?.name || 'Unknown User',
        location: location || { latitude: 0, longitude: 0 },
        status: 'active',
        timestamp: new Date().toISOString(),
      });
      setStatus('sent');
    } catch (err) {
      console.error("Alert failed:", err);
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        {status === 'idle' && (
          <motion.div 
            key="idle"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="text-center space-y-8"
          >
            <div className="w-24 h-24 bg-rose-100 rounded-full flex items-center justify-center text-rose-500 mx-auto mb-4">
              <ShieldAlert size={48} />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-800 mb-4">Emergency SOS</h1>
              <p className="text-slate-500 text-lg">Press the button below to immediately notify your emergency contacts and share your live location.</p>
            </div>

            <button
              onClick={startCountdown}
              className="w-64 h-64 bg-rose-500 rounded-full shadow-2xl shadow-rose-200 flex flex-col items-center justify-center text-white hover:bg-rose-600 transition-all active:scale-95 group relative"
            >
              <div className="absolute inset-0 rounded-full bg-rose-500 animate-ping opacity-20 group-hover:opacity-40"></div>
              <AlertCircle size={80} className="mb-2" />
              <span className="text-2xl font-black tracking-widest">PANIC</span>
            </button>
            
            <p className="text-slate-400 font-medium">Hold for 3 seconds or tap to start countdown</p>
          </motion.div>
        )}

        {status === 'counting' && (
          <motion.div 
            key="counting"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-12"
          >
            <h2 className="text-3xl font-bold text-slate-800">Triggering SOS in...</h2>
            <div className="text-[12rem] font-black text-rose-500 leading-none tabular-nums">
              {countdown}
            </div>
            <button
              onClick={cancelSOS}
              className="px-12 py-4 bg-slate-800 text-white rounded-2xl font-bold text-xl shadow-xl hover:bg-slate-900 transition-all"
            >
              CANCEL
            </button>
          </motion.div>
        )}

        {status === 'active' && (
          <motion.div 
            key="active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-8 w-full"
          >
            <div className="relative w-48 h-48 mx-auto">
              <div className="absolute inset-0 bg-rose-500 rounded-full animate-ping opacity-25"></div>
              <div className="absolute inset-4 bg-rose-500 rounded-full flex items-center justify-center text-white shadow-2xl">
                <Loader2 size={64} className="animate-spin" />
              </div>
            </div>
            
            <div className="space-y-4">
              <h2 className="text-3xl font-bold text-rose-600 animate-pulse">SOS ACTIVE</h2>
              <p className="text-slate-600 font-medium">Notifying contacts and recording evidence...</p>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full">
              <div className="bg-white p-6 rounded-3xl border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                  <MapPin size={24} />
                </div>
                <div className="text-left">
                  <p className="text-xs text-slate-400 font-bold uppercase">Location</p>
                  <p className="text-sm font-bold text-slate-800">{location ? 'Tracking...' : 'Fetching...'}</p>
                </div>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600">
                  <Video size={24} />
                </div>
                <div className="text-left">
                  <p className="text-xs text-slate-400 font-bold uppercase">Recording</p>
                  <p className="text-sm font-bold text-slate-800">Live Feed</p>
                </div>
              </div>
            </div>

            {profile?.emergencyContacts?.[0] && (
              <a 
                href={`tel:${profile.emergencyContacts[0].phone}`}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 animate-bounce"
              >
                <Phone size={20} />
                Call {profile.emergencyContacts[0].name} (Primary)
              </a>
            )}
          </motion.div>
        )}

        {status === 'sent' && (
          <motion.div 
            key="sent"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8"
          >
            <div className="w-32 h-32 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-500 mx-auto">
              <CheckCircle2 size={64} />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Alert Sent Successfully</h2>
              <p className="text-slate-500">Your emergency contacts have been notified with your live location and recorded evidence.</p>
            </div>
            
            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 text-left">
              <h4 className="font-bold text-emerald-900 mb-4">Contacts Notified:</h4>
              <div className="space-y-3">
                {profile?.emergencyContacts?.map((c, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="font-medium text-emerald-800">{c.name}</span>
                    <span className="text-xs bg-white px-2 py-1 rounded-lg text-emerald-600 font-bold">SMS SENT</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setStatus('idle')}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all"
            >
              Back to Dashboard
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
