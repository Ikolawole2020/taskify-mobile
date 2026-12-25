import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API from '../../lib/api';
import { useNotifications } from '../../lib/notifications';
import {
  Colors,
  formatDateTime,
  Spacing,
  Radius,
  Toast,
  chatStatus,
  paymentStatusLabels,
} from '../../constants/theme';

export default function InboxScreen() {
  const styles = getStyles();
  const { refresh, decrement } = useNotifications();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await API.get('notifications/');
      setNotifications(res.data || []);
    } catch (error) {
      console.warn('Error fetching notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markAsRead = async (item: any) => {
    if (item.is_read) return;
    try {
      await API.patch(`notifications/${item.id}/`, { is_read: true });
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      );
      decrement(1);
    } catch (error) {
      console.warn(error);
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.is_read);
    if (unread.length === 0) return;
    setMarkingAll(true);
    try {
      await Promise.all(
        unread.map((n) => API.patch(`notifications/${n.id}/`, { is_read: true }))
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await refresh();
    } catch (error) {
      console.warn(error);
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Inbox</Text>
          <Text style={styles.headerSubtitle}>
            {unreadCount > 0
              ? `${unreadCount} unread update${unreadCount > 1 ? 's' : ''}`
              : "You're all caught up"}
          </Text>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.markAllBtn}
            onPress={markAllRead}
            disabled={markingAll}
          >
            <Ionicons name="checkmark-done-outline" size={16} color={Colors.primary} />
            <Text style={styles.markAllText}>
              {markingAll ? 'Marking…' : 'Mark all read'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <Ionicons name="notifications-outline" size={36} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptySubtitle}>
            New booking updates, job requests and messages will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.notifCard, !item.is_read && styles.notifCardUnread]}
              onPress={() => markAsRead(item)}
              activeOpacity={0.8}
            >
              <View style={[styles.notifIcon, !item.is_read && styles.notifIconUnread]}>
                <Ionicons
                  name={item.is_read ? 'notifications-outline' : 'notifications'}
                  size={18}
                  color={item.is_read ? Colors.textMuted : Colors.primary}
                />
              </View>
              <View style={styles.notifContent}>
                <Text style={[styles.notifTitle, !item.is_read && styles.notifTitleUnread]}>
                  {item.title}
                </Text>
                <Text style={styles.notifMessage}>{item.message}</Text>
                <Text style={styles.notifTime}>
                  {item.created_at ? formatDateTime(item.created_at) : ''}
                </Text>
              </View>
              {!item.is_read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.md,
      paddingTop: 12,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: '900',
      color: Colors.text,
      letterSpacing: -0.5,
    },
    headerSubtitle: {
      fontSize: 12,
      color: Colors.textSecondary,
      marginTop: 2,
    },
    markAllBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: `rgba(${Math.floor(37)}, ${Math.floor(99)}, ${Math.floor(235)}, 0.1)`,
      borderColor: `rgba(${Math.floor(59)}, ${Math.floor(130)}, ${Math.floor(246)}, 0.3)`,
      borderWidth: 1,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: Radius.md,
    },
    markAllText: {
      color: Colors.primary,
      fontSize: 11,
      fontWeight: '700',
    },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyBox: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.xl,
    },
    emptyIcon: {
      width: 72,
      height: 72,
      borderRadius: 20,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: Colors.text,
    },
    emptySubtitle: {
      fontSize: 12,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginTop: 4,
    },
    listContainer: { padding: Spacing.md, gap: Spacing.md },
    notifCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      padding: Spacing.md,
    },
    notifCardUnread: {
      borderColor: `rgba(${Math.floor(59)}, ${Math.floor(130)}, ${Math.floor(246)}, 0.4)`,
      backgroundColor: `rgba(${Math.floor(37)}, ${Math.floor(99)}, ${Math.floor(235)}, 0.06)`,
    },
    notifIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: `rgba(${Math.floor(255)}, ${Math.floor(255)}, ${Math.floor(255)}, 0.8)`,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    notifIconUnread: {
      backgroundColor: `rgba(${Math.floor(37)}, ${Math.floor(99)}, ${Math.floor(235)}, 0.15)`,
    },
    notifContent: { flex: 1 },
    notifTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.textSecondary,
    },
    notifTitleUnread: {
      color: Colors.text,
      fontWeight: '700',
    },
    notifMessage: {
      fontSize: 12,
      color: Colors.textSecondary,
      marginTop: 3,
      lineHeight: 16,
    },
    notifTime: {
      fontSize: 10,
      color: Colors.textMuted,
      marginTop: 6,
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: Colors.primary,
      marginLeft: 8,
      marginTop: 4,
    },
  });