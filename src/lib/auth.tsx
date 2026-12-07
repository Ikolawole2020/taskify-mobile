import React, { createContext, useContext, useEffect, useState } from 'react';
import API, { tokenStorage } from './api';
import { registerForPushNotifications } from './push';

type User = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
  is_verified: boolean;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        setUser(null);
        return;
      }
      const res = await API.get('me/');
      setUser(res.data);
      // Register device for push notifications once we know the user is logged in
      registerForPushNotifications();
    } catch (error) {
      console.warn('Error fetching user:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await tokenStorage.clearTokens();
    setUser(null);
  };

  useEffect(() => {
    refreshUser();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);