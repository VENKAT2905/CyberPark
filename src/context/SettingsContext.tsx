import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

type Setting = {
  key: string;
  value: string;
  description: string;
};

type SettingsContextType = {
  settings: Setting[];
  currencySymbol: string;
  refreshSettings: () => Promise<void>;
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

import { useAuth } from './AuthContext';

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [settings, setSettings] = useState<Setting[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        
        setSettings(data);
        const currencySetting = data.find((s: Setting) => s.key === 'currency_symbol');
        if (currencySetting) {
          setCurrencySymbol(currencySetting.value);
        }
      } else {
        console.error('Failed to fetch settings:', res.status, res.statusText);
      }
    } catch (e) {
      console.error('Failed to fetch settings');
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchSettings();
    }
  }, [token]);

  return (
    <SettingsContext.Provider value={{ settings, currencySymbol, refreshSettings: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
