import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import API, { tokenStorage } from './api';
import { useAuth } from './auth';

type NotificationContextType = {
  /** Number of unread notifications for the current user */
  unreadCount: number;
  /** Re-fetch from the server and update the badge count */
  refresh: () => Promise<void>;
  /** Optimistically lower the count (e.g. when one item is opened) */
  decrement: (n?: number) => void;
  /** Clear the badge (e.g. on logout) */
  reset: () => void;
};

const NotificationContext = createContext<NotificationContextType>({
  unreadCount: 0,
  refresh: async () => {},
  decrement: () => {},
  reset: () => {},
});

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        setUnreadCount(0);
        return;
      }
      const res = await API.get('notifications/');
      const list = res.data || [];
      const unread = list.filter((n: any) => !n.is_read).length;
      setUnreadCount(unread);
    } catch {
      // Network or auth issue — keep the last known count.
    }
  }, []);

  // Re-sync whenever the signed-in user changes (login / logout / role).
  useEffect(() => {
    if (user) {
      refresh();
    } else {
      setUnreadCount(0);
    }
  }, [user, refresh]);

  const decrement = useCallback((n = 1) => {
    setUnreadCount((prev) => Math.max(0, prev - n));
  }, []);

  const reset = useCallback(() => setUnreadCount(0), []);

  return (
    <NotificationContext.Provider value={{ unreadCount, refresh, decrement, reset }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
