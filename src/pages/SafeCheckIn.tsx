import React, { useState, useEffect, useRef } from 'react';
import { 
  Timer, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  ShieldCheck,
  BellRing
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFirebase } from '../components/FirebaseProvider';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase';
import { cn } from '../lib/utils';

export default function SafeCheckIn() {
  const { profile, user } = useFirebase();
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [initialTime, setInitialTime] = useState(30); // default 30 mins
  const [isExpired, setIsExpired] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (timerActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerActive) {
      handleTimerExpire();
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerActive, timeLeft]);

  const startTimer = () => {
    setTimeLeft(initialTime * 60);
    setTimerActive(true);
    setIsExpired(false);
  };

  const cancelTimer = () => {
    setTimerActive(false);
    setTimeLeft(0);
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const handleCheckIn = () => {
    cancelTimer();
    // In a real app, we might log this successful check-in
  };

  const handleTimerExpire = async () => {
    setTimerActive(false);
    setIsExpired(true);
    if (intervalRef.current) clearInterval(intervalRef.current);

    // Notify emergency contacts
    if (user) {
      try {
        await addDoc(collection(db, 'alerts'), {
          uid: user.uid,
          userName: profile?.name || 'Unknown User',
          status: 'active',
          type: 'check-in-missed',
          timestamp: new Date().toISOString(),
          location: null // Could fetch location here too
        });
      } catch (err) {
        console.error("Failed to send check-in alert:", err);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
            <Timer size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Safe Check-in</h1>
            <p className="text-slate-500">Set a timer when you're heading out. We'll notify your contacts if you don't check in.</p>
          </div>
        </div>

        {!timerActive && !isExpired ? (
          <div className="space-y-8">
            <div className="grid grid-cols-3 gap-4">
              {[15, 30, 60, 120, 180, 240].map((mins) => (
                <button
                  key={mins}
                  onClick={() => setInitialTime(mins)}
                  className={cn(
                    "p-4 rounded-2xl border-2 transition-all font-bold text-lg",
                    initialTime === mins 
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100" 
                      : "bg-slate-50 border-slate-100 text-slate-600 hover:border-indigo-200"
                  )}
                >
                  {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                </button>
              ))}
            </div>

            <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100 flex items-start gap-4">
              <ShieldCheck className="text-indigo-600 shrink-0" size={24} />
              <p className="text-sm text-indigo-900 leading-relaxed">
                If you don't press the "Check-in" button before the timer ends, an SOS alert will be sent to <strong>{profile?.emergencyContacts?.length || 0} contacts</strong>.
              </p>
            </div>

            <button
              onClick={startTimer}
              className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-bold text-xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
            >
              Start Safety Timer
            </button>
          </div>
        ) : timerActive ? (
          <div className="text-center space-y-8 py-8">
            <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle
                  cx="128"
                  cy="128"
                  r="120"
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="12"
                />
                <motion.circle
                  cx="128"
                  cy="128"
                  r="120"
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="12"
                  strokeDasharray={754}
                  initial={{ strokeDashoffset: 754 }}
                  animate={{ strokeDashoffset: 754 * (1 - timeLeft / (initialTime * 60)) }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </svg>
              <div className="text-center z-10">
                <p className="text-5xl font-black text-slate-800 tabular-nums">{formatTime(timeLeft)}</p>
                <p className="text-slate-400 font-bold uppercase tracking-widest mt-2">Time Left</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleCheckIn}
                className="py-4 bg-emerald-500 text-white rounded-2xl font-bold shadow-lg shadow-emerald-100 hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={20} />
                I'm Safe
              </button>
              <button
                onClick={cancelTimer}
                className="py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
              >
                <XCircle size={20} />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8 py-8"
          >
            <div className="w-24 h-24 bg-rose-100 rounded-full flex items-center justify-center text-rose-500 mx-auto">
              <BellRing size={48} className="animate-bounce" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-rose-600">Timer Expired!</h2>
              <p className="text-slate-500 text-lg">An SOS alert has been sent to your emergency contacts.</p>
            </div>
            <button
              onClick={() => setIsExpired(false)}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all"
            >
              Back to Setup
            </button>
          </motion.div>
        )}
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Clock size={20} className="text-indigo-600" />
          Recent Check-ins
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p className="font-bold text-slate-800">Safe Arrival at Home</p>
                <p className="text-xs text-slate-500">Yesterday, 10:30 PM</p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-white px-3 py-1 rounded-lg border border-emerald-100">SUCCESS</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-100 rounded-xl flex items-center justify-center text-rose-600">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="font-bold text-slate-800">Missed Check-in (Work)</p>
                <p className="text-xs text-slate-500">2 days ago, 9:15 AM</p>
              </div>
            </div>
            <span className="text-xs font-bold text-rose-600 bg-white px-3 py-1 rounded-lg border border-rose-100">ALERT SENT</span>
          </div>
        </div>
      </div>
    </div>
  );
}
