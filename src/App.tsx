import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { FirebaseProvider, useFirebase } from './components/FirebaseProvider';
import { Layout } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import ProfileSetup from './pages/ProfileSetup';
import SOS from './pages/SOS';
import Chat from './pages/Chat';
import Reports from './pages/Reports';
import SafeCheckIn from './pages/SafeCheckIn';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading } = useFirebase();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-indigo-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-indigo-600 font-medium animate-pulse">Initializing SheShield...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (!profile && window.location.pathname !== '/setup') {
    return <Navigate to="/setup" />;
  }

  return <Layout>{children}</Layout>;
};

export default function App() {
  return (
    <FirebaseProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<ProfileSetup />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/sos" element={<ProtectedRoute><SOS /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/report" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
          <Route path="/checkin" element={<ProtectedRoute><SafeCheckIn /></ProtectedRoute>} />
          {/* Add other routes as needed */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </FirebaseProvider>
  );
}
