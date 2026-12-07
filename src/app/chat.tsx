import React, { useEffect, useState, useRef } from 'react';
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
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Colors, getInitials, formatDateTime } from '../constants/theme';

export default function ChatScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { roomId, bookingTitle } = useLocalSearchParams();
  const { user: currentUser } = useAuth();

  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [canChat, setCanChat] = useState<boolean | null>(null);
  const listRef = useRef<FlatList>(null);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      // roomId arrives as a string from URL params; coerce to a number
      const numericRoomId = Number(roomId);
      if (!numericRoomId) {
        setLoading(false);
        return;
      }

      const res = await API.get(`messages/?room=${numericRoomId}`);
      setMessages(res.data || []);
      // Scroll to the latest message once loaded
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      console.warn('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  // Whether the current user may chat here (payment must be confirmed first).
  const fetchRoomAccess = async () => {
    try {
      const res = await API.get(`chat-rooms/${Number(roomId)}/`);
      setCanChat(!!res.data.can_chat);
    } catch (error) {
      setCanChat(false);
    }
  };

  useEffect(() => {
    if (roomId) fetchRoomAccess();
  }, [roomId]);

  // Only load messages once we've confirmed the room is unlocked.
  useEffect(() => {
    if (canChat === true) fetchMessages();
  }, [roomId, canChat]);

  const handleSend = async () => {
    if (canChat !== true || !input.trim()) return;

    setSending(true);
    try {
      await API.post('messages/', {
        room: Number(roomId),
        content: input.trim(),
      });
      setInput('');
      // Refresh messages
      const res = await API.get(`messages/?room=${Number(roomId)}`);
      setMessages(res.data || []);
    } catch (error) {
      console.warn('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: any }) => {
    const isMine = currentUser && item.sender?.id === currentUser.id;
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
        <View style={{ width: 40 }} />
      </View>

      {/* Messages */}
      {canChat === false ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <Ionicons name="lock-closed" size={36} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>Chat locked</Text>
          <Text style={styles.emptySubtitle}>
            Messaging with this provider unlocks once your payment is confirmed.
          </Text>
        </View>
      ) : loading ? (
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
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />
      )}

      {/* Input Bar */}
      {canChat !== false && (
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor={Colors.textMuted}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            editable={canChat === true}
          />
          <TouchableOpacity
            style={[styles.sendButton, (canChat !== true || !input.trim() || sending) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={canChat !== true || !input.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      )}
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