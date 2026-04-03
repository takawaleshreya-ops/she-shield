import React, { useState } from 'react';
import { 
  MapPin, 
  Camera, 
  FileText, 
  Send, 
  CheckCircle2,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFirebase } from '../components/FirebaseProvider';
import { addDoc, collection } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';

export default function Reports() {
  const { user, profile } = useFirebase();
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const fetchLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => console.error(err),
      { enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !description || !location) return;
    setLoading(true);

    try {
      let imageURL = '';
      if (image) {
        const imageRef = ref(storage, `incidents/${user.uid}/${Date.now()}_${image.name}`);
        await uploadBytes(imageRef, image);
        imageURL = await getDownloadURL(imageRef);
      }

      await addDoc(collection(db, 'incidents'), {
        uid: user.uid,
        description,
        location,
        imageURL,
        timestamp: new Date().toISOString(),
      });

      setSuccess(true);
      setDescription('');
      setLocation(null);
      setImage(null);
      setImagePreview(null);
      
      setTimeout(() => setSuccess(false), 5000);
    } catch (error) {
      console.error("Report failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
            <AlertCircle size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Report an Incident</h1>
            <p className="text-slate-500">Help the community by reporting unsafe areas or incidents.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <FileText size={18} className="text-indigo-600" />
              Description
            </label>
            <textarea
              required
              rows={4}
              placeholder="What happened? Describe the situation or area..."
              className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <MapPin size={18} className="text-indigo-600" />
                Location
              </label>
              <button
                type="button"
                onClick={fetchLocation}
                className={cn(
                  "w-full px-6 py-4 rounded-2xl border transition-all flex items-center justify-center gap-2 font-bold",
                  location 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600" 
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                )}
              >
                {location ? (
                  <>
                    <CheckCircle2 size={20} />
                    Location Captured
                  </>
                ) : (
                  <>
                    <MapPin size={20} />
                    Get Current Location
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Camera size={18} className="text-indigo-600" />
                Evidence (Optional)
              </label>
              <label className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-100 transition-all flex items-center justify-center gap-2 font-bold cursor-pointer overflow-hidden">
                <Camera size={20} />
                {image ? image.name : 'Upload Photo'}
                <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </label>
            </div>
          </div>

          {imagePreview && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-200"
            >
              <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
              <button 
                type="button"
                onClick={() => { setImage(null); setImagePreview(null); }}
                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-all"
              >
                <X size={20} />
              </button>
            </motion.div>
          )}

          <button
            type="submit"
            disabled={loading || !description || !location}
            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:scale-100"
          >
            {loading ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <>
                <Send size={20} />
                Submit Report
              </>
            )}
          </button>
        </form>
      </div>

      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-emerald-500 text-white p-6 rounded-3xl shadow-xl flex items-center gap-4"
          >
            <CheckCircle2 size={32} />
            <div>
              <p className="font-bold text-lg">Report Submitted!</p>
              <p className="text-emerald-100 text-sm">Thank you for helping keep the community safe.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const cn = (...classes: string[]) => classes.filter(Boolean).join(' ');
