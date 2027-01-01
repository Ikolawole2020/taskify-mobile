import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Colors, getInitials, formatDateTime } from '../constants/theme';

function firstParam(value: any): string {
  if (Array.isArray(value)) return String(value[0] ?? '');
  return value == null ? '' : String(value);
}

export default function ChatScreen() {
  const styles = getStyles();
  const router = useRouter();
  const params = useLocalSearchParams();
  const roomIdParam = firstParam(params.roomId);
  const bookingIdParam = firstParam(params.bookingId);
  const bookingTitleParam = firstParam(params.bookingTitle);
  const { user: currentUser } = useAuth();

  const [roomId, setRoomId] = useState<string>(roomIdParam);
  const [bookingTitle, setBookingTitle] = useState<string>(bookingTitleParam);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  // Chat is always open (no payment gating). Keep backend fields for reference only.
  const resolveAccess = useCallback(async () => {
    const numericRoomId = Number(roomId);
    if (!Number.isFinite(numericRoomId) || numericRoomId <= 0) {
      // If only a bookingId was passed, resolve its chat_room_id from the booking.
      const numericBookingId = Number(bookingIdParam);
      if (Number.isFinite(numericBookingId) && numericBookingId > 0) {
        try {
          const bookingRes = await API.get(`bookings/${numericBookingId}/`);
          const foundRoom = bookingRes.data?.chat_room_id || bookingRes.data?.chat_room;
          if (foundRoom) {
            setRoomId(String(foundRoom));
            setBookingTitle((title) => title || bookingRes.data?.title || 'Booking Chat');
            return;
          }
        } catch (error: any) {
          setNotice(getApiErrorMessage(error, 'Could not load this booking.'));
        }
      }
      setNotice('Invalid chat room. Please reopen this chat from the booking.');
      return;
    }

    try {
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      const roomRes = await API.get(`chat-rooms/${numericRoomId}/`);
      const room = roomRes.data || {};
      setBookingTitle((title) => title || room.booking_title || 'Booking Chat');
    } catch (error: any) {
      // Transient/network errors must not disable the composer.
      setNotice(getApiErrorMessage(error, 'Could not verify chat access.'));
    }
  }, [roomId, bookingIdParam, router]);

  const fetchMessages = useCallback(async (silent = false) => {
    const numericRoomId = Number(roomId);
    if (!Number.isFinite(numericRoomId) || numericRoomId <= 0) {
      setLoading(false);
      return;
    }
    try {
      if (!silent) setLoading(true);
      const res = await API.get(`messages/?room=${numericRoomId}`);
      setMessages(Array.isArray(res.data) ? res.data : []);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error: any) {
      if (!silent) {
        const detail = getApiErrorMessage(error, 'Could not load messages.');
        setNotice(detail);
        if (Platform.OS !== 'web') Alert.alert('Chat', detail);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    resolveAccess();
  }, [resolveAccess]);

  // Always attempt to load messages; chat is always open
  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Poll for incoming messages so no manual refresh is needed.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages(true);
    }, 8000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  const onRefresh = () => {
    setRefreshing(true);
    Promise.all([resolveAccess(), fetchMessages()]).finally(() => setRefreshing(false));
  };

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;

    const room = Number(roomId);
    if (!Number.isFinite(room) || room <= 0) {
      const msg = 'Invalid chat room. Please reopen this chat from the booking.';
      setNotice(msg);
      Alert.alert('Message not sent', msg);
      return;
    }

    setSending(true);
    setNotice(null);
    try {
      const res = await API.post('messages/', {
        room,
        content,
        ...(currentUser?.id ? { sender: currentUser.id } : {}),
      });
      // Keep the input until the server confirms the message, then clear it.
      setInput('');
      if (res.data?.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]
        );
      }
      await fetchMessages(true);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error: any) {
      console.warn('Error sending message:', error);
      const detail = getApiErrorMessage(error, 'Failed to send message. Please try again.');
      setNotice(`Message not sent: ${detail}`);
      if (Platform.OS !== 'web') Alert.alert('Message not sent', detail);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: any }) => {
    const isMine = currentUser && String(item.sender?.id ?? item.sender) === String(currentUser.id);
    return (
      <View style={[styles.messageRow, isMine ? styles.messageRowMine : styles.messageRowTheirs]}>
        {!isMine && (
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>
              {getInitials(item.sender?.username || 'U')}
            </Text>
          </View>
        )}
        <View style={[styles.messageBubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
          {!isMine && (
            <Text style={styles.senderName}>{item.sender?.username || 'User'}</Text>
          )}
          <Text style={[styles.messageText, isMine && styles.messageTextMine]}>
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isMine && styles.messageTimeMine]}>
            {item.timestamp ? formatDateTime(item.timestamp) : ''}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {bookingTitle || 'Booking Chat'}
          </Text>
          <Text style={styles.headerSubtitle}>Live conversation</Text>
        </View>
        <TouchableOpacity style={styles.backButton} onPress={onRefresh}>
          <Ionicons name="refresh" size={18} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* Caution Banner - Always visible */}
      <View style={styles.cautionBanner}>
        <Text style={styles.cautionIcon}>⚠️</Text>
        <View style={styles.cautionTextContainer}>
          <Text style={styles.cautionTitle}>Stay safe on Taskifyer</Text>
          <Text style={styles.cautionBody}>
            Never pay or communicate outside the platform. We don't support off-platform transactions. If someone asks you to pay directly, report them immediately.
          </Text>
        </View>
      </View>

      {notice ? (
        <TouchableOpacity style={styles.noticeBanner} onPress={() => setNotice(null)}>
          <Ionicons name="information-circle-outline" size={16} color={Colors.amber} />
          <Text style={styles.noticeText}>{notice}</Text>
        </TouchableOpacity>
      ) : null}

      {/* Messages */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : messages.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <Ionicons name="chatbubbles-outline" size={36} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptySubtitle}>Start the conversation with your provider!</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />
      )}

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={Colors.textMuted}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!input.trim() || sending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!input.trim() || sending}
          accessibilityLabel="Send message"
        >
          {sending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons name="send" size={18} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  headerSubtitle: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  cautionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.35)',
  },
  cautionIcon: { fontSize: 18, marginTop: 2 },
  cautionTextContainer: { flex: 1 },
  cautionTitle: { fontSize: 12, fontWeight: '700', color: '#fbbf24', marginBottom: 2 },
  cautionBody: { fontSize: 11, color: '#fbbf24', lineHeight: 16 },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  noticeText: { flex: 1, fontSize: 12, color: Colors.amber },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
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
  emptyTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
  emptySubtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  messagesList: { padding: 16, gap: 10 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  messageRowMine: { justifyContent: 'flex-end' },
  messageRowTheirs: { justifyContent: 'flex-start' },
  avatarSmall: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmallText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  messageBubble: {
    maxWidth: '75%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMine: {
    backgroundColor: Colors.blue,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  senderName: { fontSize: 10, fontWeight: '700', color: Colors.blueLight, marginBottom: 2 },
  messageText: { fontSize: 13, color: Colors.text, lineHeight: 18 },
  messageTextMine: { color: '#fff' },
  messageTime: { fontSize: 9, color: Colors.textMuted, marginTop: 4, alignSelf: 'flex-end' },
  messageTimeMine: { color: 'rgba(255,255,255,0.7)' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.surface,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text,
    maxHeight: 100,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: { opacity: 0.5 },
});
