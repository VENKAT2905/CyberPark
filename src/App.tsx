import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import DirectServices from './pages/DirectServices';
import DailyRegister from './pages/DailyRegister';
import CollectionReport from './pages/CollectionReport';
import Settings from './pages/Settings';
import RatePlan from './pages/RatePlan';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <Toaster position="top-right" richColors />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/rate-plan" element={<RatePlan />} />
          <Route path="/services" element={<DirectServices />} />
          <Route path="/reports/daily" element={<DailyRegister />} />
          <Route path="/reports/collection" element={<CollectionReport />} />
          <Route path="/settings" element={<Settings />} />
          {/* Add more routes here as we build them */}
        </Route>
      </Routes>
      </SettingsProvider>
    </AuthProvider>
  );
}
