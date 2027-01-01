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
  TextInput,
  Alert,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Colors, formatPrice } from '../../constants/theme';
import RemoteImage from '../../components/RemoteImage';

const TABS = ['ALL', 'PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED'];

const CANCEL_REASONS = [
  'Changed my mind',
  'Found another provider',
  'Schedule conflict',
  'Provider unresponsive',
  'Price too high',
  'Other',
];

export default function BookingsScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const isProvider = user?.role === 'PROVIDER';
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Review state
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Cancel reason modal state
  const [cancelReasonModalVisible, setCancelReasonModalVisible] = useState(false);
  const [cancellingBookingId, setCancellingBookingId] = useState<number | null>(null);
  const [selectedCancelReason, setSelectedCancelReason] = useState<string>('');
  const [customCancelReason, setCustomCancelReason] = useState<string>('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        Alert.alert('Login Required', 'Please log in to view your bookings.', [
          { text: 'Login', onPress: () => router.replace('/login') },
          { text: 'Cancel', style: 'cancel' },
        ]);
        return;
      }

      const bookingsRes = await API.get('bookings/');
      setBookings(bookingsRes.data || []);

      // Ensure user role is loaded
      if (!user) {
        await refreshUser();
      }
    } catch (error: any) {
      console.warn('Error fetching bookings:', error?.response || error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleAction = async (bookingId: number, action: string) => {
    setActionLoadingId(bookingId);
    try {
      // Completion confirmation lives under the payments app
      const endpoint =
        action === 'confirm-completion'
          ? `payments/confirm-completion/${bookingId}/`
          : `bookings/${bookingId}/${action}/`;
      await API.post(endpoint);
      const res = await API.get('bookings/');
      setBookings(res.data || []);
      const successMessages: Record<string, string> = {
        accept: 'Booking accepted!',
        reject: 'Booking declined.',
        complete: 'Job marked as done.',
        cancel: 'Booking cancelled successfully.',
        dispute: 'Dispute opened. Our team will review it.',
        'confirm-completion': 'Completion confirmed — provider payout released!',
      };
      Alert.alert('Success', successMessages[action] || 'Done!');
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, `Failed to ${action.replace('-', ' ')} booking`));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSubmitReview = async (bookingId: number) => {
    setSubmittingReview(true);
    try {
      await API.post('reviews/', {
        booking: bookingId,
        rating: Number(rating),
        comment: comment.trim(),
      });
      Alert.alert('Success', 'Thank you! Your review has been published.');
      setReviewingId(null);
      setRating(5);
      setComment('');
      const res = await API.get('bookings/');
      setBookings(res.data || []);
    } catch (error: any) {
      console.warn(error);
      Alert.alert('Error', error.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Cross-platform confirmation: Alert.alert is a no-op on web,
  // so use window.confirm there instead.
  const confirmAction = (
    title: string,
    message: string,
    onConfirm: () => void,
    confirmLabel = 'Confirm'
  ) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    } else {
      Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel' },
        { text: confirmLabel, style: 'destructive', onPress: onConfirm },
      ]);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'PENDING':
        return { color: Colors.amber, icon: 'time-outline' as const };
      case 'ACCEPTED':
        return { color: Colors.blueLight, icon: 'sync-outline' as const };
      case 'AWAITING_CONFIRMATION':
        return { color: Colors.cyan, icon: 'hourglass-outline' as const };
      case 'COMPLETED':
        return { color: Colors.emerald, icon: 'checkmark-circle-outline' as const };
      case 'CANCELLED':
      case 'REJECTED':
        return { color: Colors.rose, icon: 'close-circle-outline' as const };
      default:
        return { color: Colors.textSecondary, icon: 'ellipse-outline' as const };
    }
  };

  const filteredBookings = bookings.filter((b: any) => {
    if (activeTab === 'ALL') return true;
    return b.status === activeTab;
  });

  const renderBookingCard = ({ item }: { item: any }) => {
    const statusStyle = getStatusStyle(item.status);
    // A booking belongs to this user as a provider if they own its provider profile.
    // Using ownership (not just the global role flag) keeps provider actions correct
    // even if the cached role is momentarily out of sync.
    const isProvider = user?.role === 'PROVIDER' || item.provider?.user?.id === user?.id;
    const otherParty = isProvider ? item.customer : item.provider?.user;
    return (
      <View style={styles.card}>
          <View style={styles.cardHeader}>
            <RemoteImage
              uri={otherParty?.profile_picture}
              style={styles.cardAvatar}
              fallback={
                <Text style={styles.cardAvatarText}>
                  {(otherParty?.username || '?').charAt(0).toUpperCase()}
                </Text>
              }
            />
            <TouchableOpacity
              style={styles.serviceNameRow}
              onPress={() => router.push({ pathname: '/booking-detail' as any, params: { id: item.id } })}
            >
              <Text style={styles.serviceName} numberOfLines={1}>
                {item.title || item.service?.title || 'Service Booking'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
            </TouchableOpacity>
            <View style={[styles.statusBadge, { borderColor: `${statusStyle.color}33`, backgroundColor: `${statusStyle.color}11` }]}>
              <Ionicons name={statusStyle.icon} size={11} color={statusStyle.color} />
              <Text style={[styles.statusText, { color: statusStyle.color }]}>
                {item.status === 'ACCEPTED'
                  ? 'In Progress'
                  : item.status === 'AWAITING_CONFIRMATION'
                    ? 'Awaiting Your Confirmation'
                    : item.status.charAt(0) + item.status.slice(1).toLowerCase().replace(/_/g, ' ')}
              </Text>
            </View>
          </View>

        <View style={styles.cardInfoRow}>
          <Ionicons name="calendar-outline" size={13} color={Colors.blueLight} />
          <Text style={styles.cardDate}>{item.scheduled_date || 'Date TBD'}</Text>
        </View>
        {item.scheduled_time && (
          <View style={styles.cardInfoRow}>
            <Ionicons name="time-outline" size={13} color={Colors.blueLight} />
            <Text style={styles.cardDate}>{item.scheduled_time}</Text>
          </View>
        )}
        {item.address && (
          <View style={styles.cardInfoRow}>
            <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
            <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>
          </View>
        )}

        {item.customer_note ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteLabel}>CUSTOMER NOTE:</Text>
            <Text style={styles.noteText}>"{item.customer_note}"</Text>
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <Text style={styles.priceText}>{formatPrice(item.price || item.service?.price || 0)}</Text>
        </View>

        {/* Chat Button - Always available (no payment gating) */}
        {item.chat_room && (
          <TouchableOpacity
            style={styles.chatBtn}
            onPress={() =>
              router.push({
                pathname: '/chat' as any,
                params: {
                  roomId: String(item.chat_room),
                  bookingId: String(item.id),
                  bookingTitle: item.title || item.service?.title || 'Booking Chat',
                },
              })
            }
          >
            <Ionicons name="chatbubble-ellipses-outline" size={14} color={Colors.blueLight} />
            <Text style={styles.chatBtnText}>Open Chat</Text>
          </TouchableOpacity>
        )}

        {/* Provider Actions */}
        {isProvider && item.status === 'PENDING' && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.emerald }]}
              onPress={() => handleAction(item.id, 'accept')}
              disabled={actionLoadingId === item.id}
            >
              {actionLoadingId === item.id ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.actionBtnText}>Accept Booking</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.rose }]}
              onPress={() => handleAction(item.id, 'reject')}
              disabled={actionLoadingId === item.id}
            >
              {actionLoadingId === item.id ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.actionBtnText}>Decline</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {isProvider && item.status === 'ACCEPTED' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.blue, marginTop: 8 }]}
            onPress={() => handleAction(item.id, 'complete')}
            disabled={actionLoadingId === item.id}
          >
            {actionLoadingId === item.id ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.actionBtnText}>Mark as Completed</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Customer: Confirm Completion (releases escrow) */}
        {!isProvider && item.status === 'AWAITING_CONFIRMATION' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.blue, marginTop: 8 }]}
            onPress={() =>
              confirmAction(
                'Confirm Completion',
                'Confirm that this job was done? This releases payment to the provider.',
                () => handleAction(item.id, 'confirm-completion'),
                'Confirm & Release Payment'
              )
            }
            disabled={actionLoadingId === item.id}
          >
            {actionLoadingId === item.id ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-done-outline" size={16} color="#fff" />
                <Text style={styles.actionBtnText}>Confirm Completion</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* Customer Cancel */}
        {!isProvider && (item.status === 'PENDING' || item.status === 'ACCEPTED') && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.rose, marginTop: 8 }]}
            onPress={() => {
              setCancellingBookingId(item.id);
              setSelectedCancelReason('');
              setCustomCancelReason('');
              setCancelReasonModalVisible(true);
            }}
            disabled={actionLoadingId === item.id}
          >
            {actionLoadingId === item.id ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.actionBtnText}>Cancel Booking</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Customer Review */}
        {!isProvider && item.status === 'COMPLETED' && (
          <View style={styles.reviewSection}>
            {reviewingId === item.id ? (
              <View style={styles.reviewBox}>
                <Text style={styles.reviewTitle}>Leave a Review & Rating</Text>
                <View style={styles.starRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity key={star} onPress={() => setRating(star)}>
                      <Ionicons
                        name={star <= rating ? 'star' : 'star-outline'}
                        size={24}
                        color={star <= rating ? Colors.amber : Colors.textMuted}
                      />
                    </TouchableOpacity>
                  ))}
                  <Text style={styles.starLabel}>{rating} / 5 Stars</Text>
                </View>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="How was your experience with this artisan?"
                  placeholderTextColor={Colors.textMuted}
                  value={comment}
                  onChangeText={setComment}
                  multiline
                />
                <View style={styles.reviewActions}>
                  <TouchableOpacity
                    style={styles.submitReviewBtn}
                    onPress={() => handleSubmitReview(item.id)}
                    disabled={submittingReview}
                  >
                    <Text style={styles.submitReviewText}>
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setReviewingId(null)} style={styles.cancelReviewBtn}>
                    <Text style={styles.cancelReviewText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.reviewPromptBtn}
                onPress={() => setReviewingId(item.id)}
              >
                <Ionicons name="star" size={13} color={Colors.blueLight} />
                <Text style={styles.reviewPromptText}>Leave a Review</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  // Cancel Reason Modal
  const handleCancelConfirm = async () => {
    if (!cancellingBookingId) return;
    let reason = selectedCancelReason;
    if (selectedCancelReason === 'Other') {
      reason = customCancelReason.trim();
      if (!reason) {
        Alert.alert('Error', 'Please provide a reason for cancellation.');
        return;
      }
    }
    setCancelReasonModalVisible(false);
    // Call the cancellation API with the reason
    setActionLoadingId(cancellingBookingId);
    try {
      await API.post(`bookings/${cancellingBookingId}/cancel/`, { reason });
      const res = await API.get('bookings/');
      setBookings(res.data || []);
      Alert.alert('Success', 'Booking cancelled successfully.');
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to cancel booking'));
    } finally {
      setActionLoadingId(null);
      setCancellingBookingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Bookings</Text>
          <Text style={styles.headerSubtitle}>Manage your appointments</Text>
        </View>
        {user?.role !== 'PROVIDER' && (
          <TouchableOpacity style={styles.newButton} onPress={() => router.push('/(tabs)/home')}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.newButtonText}>Book</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
       ) : filteredBookings.length === 0 ? (
         <View style={styles.emptyBox}>
           <View style={styles.emptyIcon}>
             <Ionicons
               name={isProvider ? 'briefcase-outline' : 'calendar-outline'}
               size={36}
               color={Colors.textMuted}
             />
           </View>
           <Text style={styles.emptyTitle}>
             {isProvider ? 'No job requests yet' : 'No bookings yet'}
           </Text>
           <Text style={styles.emptySubtitle}>
             {isProvider
               ? 'Once customers book your services, their requests will appear here.'
               : 'Browse verified artisans and book a service to get started.'}
           </Text>
           <TouchableOpacity
             style={isProvider ? styles.createServiceBtn : styles.browseBtn}
             onPress={() =>
               isProvider
                 ? router.push('/service-create' as any)
                 : router.push('/(tabs)/home')
             }
           >
             <Text style={isProvider ? styles.createServiceText : styles.browseBtnText}>
               {isProvider ? 'Add a Service' : 'Browse Services'}
             </Text>
           </TouchableOpacity>
         </View>
       ) : (
        <FlatList
          data={filteredBookings}
          keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
          renderItem={renderBookingCard}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Cancel Reason Modal */}
      <Modal
        visible={cancelReasonModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setCancelReasonModalVisible(false);
          setCancellingBookingId(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cancel Booking</Text>
              <TouchableOpacity onPress={() => {
                setCancelReasonModalVisible(false);
                setCancellingBookingId(null);
              }}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Please select a reason for cancellation</Text>
            
            <View style={styles.modalContent}>
              <Picker
                selectedValue={selectedCancelReason}
                onValueChange={(value: string) => setSelectedCancelReason(value)}
                style={styles.picker}
                mode="dropdown"
              >
                <Picker.Item label="Select a reason" value="" />
                {CANCEL_REASONS.map((reason) => (
                  <Picker.Item key={reason} label={reason} value={reason} />
                ))}
              </Picker>
              
              {selectedCancelReason === 'Other' && (
                <TextInput
                  style={styles.customReasonInput}
                  placeholder="Please specify the reason..."
                  placeholderTextColor={Colors.textMuted}
                  value={customCancelReason}
                  onChangeText={setCustomCancelReason}
                  multiline
                  maxLength={500}
                />
              )}
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtnSecondary}
                onPress={() => {
                  setCancelReasonModalVisible(false);
                  setCancellingBookingId(null);
                }}
              >
                <Text style={styles.modalBtnTextSecondary}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnPrimary}
                onPress={handleCancelConfirm}
                disabled={!selectedCancelReason || (selectedCancelReason === 'Other' && !customCancelReason.trim()) || actionLoadingId !== null}
              >
                <Text style={styles.modalBtnTextPrimary}>
                  {actionLoadingId === cancellingBookingId ? 'Cancelling...' : 'Confirm Cancellation'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: 16, paddingTop: 10 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
  headerSubtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  newButtonText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  tabContainer: { marginBottom: 14 },
  tabScroll: { gap: 8 },
  tab: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabActive: { backgroundColor: Colors.blue, borderColor: Colors.blueLight },
  tabText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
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
  browseBtn: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 14,
  },
  browseBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  createServiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 14,
  },
  createServiceText: { color: Colors.blueLight, fontSize: 13, fontWeight: '700' },
  listContainer: { paddingBottom: 30, gap: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardAvatar: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardAvatarText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  serviceName: { fontSize: 15, fontWeight: 'bold', color: Colors.text, flex: 1, marginRight: 8 },
  serviceNameRow: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: 8 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: { fontSize: 10, fontWeight: '700' },
  cardInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  cardDate: { fontSize: 12, color: Colors.blueLight },
  cardAddress: { fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic' },
  noteBox: {
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  noteLabel: { fontSize: 9, fontWeight: '700', color: Colors.blueLight, marginBottom: 2 },
  noteText: { fontSize: 12, color: Colors.textLight, fontStyle: 'italic' },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 8,
    alignItems: 'flex-end',
    marginTop: 8,
  },
  priceText: { fontSize: 15, fontWeight: '800', color: Colors.emerald },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderColor: 'rgba(59, 130, 246, 0.3)',
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  chatBtnText: { color: Colors.blueLight, fontSize: 11, fontWeight: '700' },
  lockNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  lockNoteText: { color: Colors.textMuted, fontSize: 10, fontStyle: 'italic' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  actionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  reviewSection: { marginTop: 10, borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingTop: 10 },
  reviewPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    borderColor: 'rgba(59, 130, 246, 0.3)',
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  reviewPromptText: { color: Colors.blueLight, fontSize: 12, fontWeight: 'bold' },
  reviewBox: {
    backgroundColor: Colors.surfaceDark,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewTitle: { color: Colors.text, fontSize: 13, fontWeight: 'bold', marginBottom: 8 },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  starLabel: { fontSize: 11, color: Colors.textSecondary, marginLeft: 6 },
  reviewInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    color: Colors.text,
    fontSize: 12,
    height: 60,
    textAlignVertical: 'top',
    marginBottom: 8,
  },
  reviewActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  submitReviewBtn: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  submitReviewText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cancelReviewBtn: { paddingVertical: 8 },
  cancelReviewText: { color: Colors.textSecondary, fontSize: 12 },

  // Cancel Reason Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    width: '100%',
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  modalContent: {
    gap: 12,
    marginBottom: 20,
  },
  picker: {
    height: 50,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    color: Colors.text,
  },
  customReasonInput: {
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    color: Colors.text,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtnSecondary: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalBtnTextSecondary: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  modalBtnPrimary: {
    flex: 1,
    backgroundColor: Colors.rose,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalBtnTextPrimary: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});