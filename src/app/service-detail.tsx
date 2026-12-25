import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo/router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../lib/api';
import {
  Colors,
  getCategoryIcon,
  getInitials,
  formatPrice,
  Radius,
  Shadow,
  actionButtonStyles,
} from '../constants/theme';
import RemoteImage from '../components/RemoteImage';
import VerifiedBadge from '../components/VerifiedBadge';
import { DateField, TimeField } from '../components/BookingDateTime';

export default function ServiceDetailScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [booking, setBooking] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    booking_date: new Date(),
    booking_time: '09:00',
    message: '',
  });
  const [formErrors, setFormErrors] = useState<any>({});
  const [showSuccess, setShowSuccess] = useState(false);
  const [rating, setRating] = useState(0);
  const [reviews, setReviews] = useState<any[]>([]);

  const router = useRouter();
  const { id: serviceId } = useLocalSearchParams();

  const loadService = useEffect(() => {
    // Simulated service data loading - in production this would be API call
    const mockService = {
      id: serviceId || '1',
      title: 'Plumbing Repair',
      description: 'Professional plumbing repair services for homes and businesses. We handle leaks, clogs, and installations with guaranteed quality.',
      price: 3500,
      category: { name: 'Plumbing', slug: 'plumbing' },
      provider: {
        id: 'p1',
        user: {
          id: 'u1',
          username: 'adekunle_plumbs',
          profile_picture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
        },
        is_verified: true,
        city: 'Lagos',
        average_rating: 4.9,
        total_reviews: 128,
        specialization: 'Residential & Commercial Plumbing',
        years_experience: 8,
        hourly_rate: 3500,
      },
      images: [
        'https://images.unsplash.com/photo-1581091011185-1c71d9e16725?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1581091460097-3ddc7bac3e91?w=800&h=600&fit=crop',
      ],
      specifications: [
        { key: 'Service Type', value: 'General Plumbing' },
        { key: 'Response Time', value: 'Within 2 hours' },
        { key: 'Warranty', value: '90 days' },
      ],
    };
    setService(mockService);
    setLoading(false);
  }, [serviceId]);

  useEffect(() => {
    loadService();
    // Fetch reviews in production
    // API.get(`/services/${serviceId}/reviews/`).then(r => setReviews(r.data || []);
  }, [loadService]);

  const handleBook = () => {
    setShowBooking(true);
  };

  const handleCancel = () => {
    setShowBooking(false);
    setFormData({
      name: '',
      phone: '',
      booking_date: new Date(),
      booking_time: '09:00',
      message: '',
    });
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: any = {};
    if (!formData.name.trim()) errors.name = 'Your name is required';
    if (!formData.phone.trim()) errors.phone = 'Phone number is required';
    if (!/^[\d\s+\-()]+$/.test(formData.phone)) errors.phone = 'Valid phone number required';
    if (!formData.booking_date) errors.booking_date = 'Select a date';
    if (!formData.booking_time) errors.booking_time = 'Select a time';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setBookingLoading(true);
    try {
      const bookingData = {
        service_id: service?.id,
        customer_name: formData.name,
        customer_phone: formData.phone,
        booking_date: formData.booking_date.toISOString().split('T')[0],
        booking_time: formData.booking_time,
        message: formData.message,
        price: service?.price,
      };
      const res = await API.post('bookings/', bookingData);
      setShowSuccess(true);
      setBooking(res.data || {});
      setShowBooking(false);
    } catch (error: any) {
      console.error('Booking error:', error);
      Alert.alert('Booking Failed', getApiErrorMessage(error));
    } finally {
      setBookingLoading(false);
    }
  };

  const starCount = 5;
  const halfStars = false;

  const renderStars = () => {
    const stars: any[] = [];
    for (let i = 1; i <= starCount; i++) {
      if (rating >= i) {
        stars.push(<Ionicons key={i} name="star" size={20} color={Colors.primary} />);
      } else if (rating === i - 0.5) {
        stars.push(<Ionicons key={i} name="star-half" size={20} color={Colors.accent} />);
      } else {
        stars.push(<Ionicons key={i} name="star-outline" size={20} color={Colors.textMuted} />);
      }
    }
    return stars;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading service details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Provider Header */ {service?.provider && (
          <View style={styles.providerHeader}>
            <RemoteImage
              uri={service.provider.user?.profile_picture}
              style={styles.providerAvatarLarge}
              fallback={<Text style={styles.avatarTextLarge}>{getInitials(service.provider.user?.username || 'P')} />}
            />
            <View style={styles.providerInfoLarge}>
              <Text style={styles.providerNameLarge}>{service.provider.user?.username || 'Provider'}</Text>
              <Text style={styles.providerCityLarge}>📍 {service.provider.city || 'Lagos'}</Text>
              <View style={styles.ratingBoxLarge}>
                {renderStars()}
                <Text style={styles.ratingTextLarge}>{service.provider.average_rating > 0 ? Number(service.provider.average_rating).toFixed(1) : 'New'} ({service.provider.total_reviews})</Text>
              </View>
              {service.provider.is_verified && <VerifiedBadge size={20} />}
            </View>
          </View>
        )]}

        {/* Service Gallery */ {service?.images && service.images.length > 0 && (
          <View style={styles.gallery}>
            {service.images.map((img: string, i: number) => (
              <Image key={i} source={{ uri: img }} style={styles.galleryImage} resizeMode="cover" />
            ))}
          </View>
        )]}

        {/* Service Details */ {service && (
          <View style={styles.detailsSection}>
            <Text style={styles.detailTitle}>Service Information</Text>

            <View style={styles.specGrid}>
              {service.specifications?.map((spec: any, i: number) => (
                <View key={i} style={styles.specItem}>
                  <Text style={styles.specKey}>{spec.key}</Text>
                  <Text style={styles.specValue}>{spec.value}</Text>
                </View>
              ))}

              {/* Price and Booking */ 
              <View style={styles.specItem} style={styles.priceSection}>
                <Text style={styles.specKey}>Starting Price</Text>
                <Text style={styles.specValue} color={Colors.primary}>{formatPrice(service.price)}</Text>
              </View>}

              <TouchableOpacity style={styles.bookNowBtn} onPress={handleBook} disabled={bookingLoading}>
                <Text style={styles.bookNowText}>{bookingLoading ? 'Booking…' : 'Book Service'}</Text>
                {bookingLoading && <Ionicons name="loader" size={16} color="#ffffff" spin />}
              </TouchableOpacity>
            </View>

            {/* Description */ 
            <View style={styles.sectionDivider} />
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.descriptionText}>{service.description || 'No description available.'}</Text>

            {/* Booking Form */ 
            {showBooking && (
              <View style={styles.bookingModal}>
                <View style={styles.modalContainer}>
                  <Text style={styles.modalTitle}>Book {service.title}</Text>
                  <TouchableOpacity onPress={handleCancel} style={styles.modalClose}>
                    <Ionicons name="close-outline" size={24} color={Colors.textMuted} />
                  </TouchableOpacity>

                  <TextInput
                    style={styles.input}
                    placeholder="Your full name"
                    value={formData.name}
                    onChangeText={setFormData({ ...formData, name: Text })}
                    autoCapitalize="words"
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Phone number"
                    keyboardType="phone-pad"
                    value={formData.phone}
                    onChangeText={setFormData({ ...formData, phone: Text })}
                  />
                  <View style={styles.dateTimeRow}>
                    <Text style={styles.labelText}>Date</Text>
                    <Text style={styles.valueText}>{formData.booking_date.toLocaleDateString()}</Text>
                  </View>
                  <View style={styles.dateTimeRow}>
                    <Text style={styles.labelText}>Time</Text>
                    <Text style={styles.valueText}>{formData.booking_time}</Text>
                  </View>
                  <TextInput
                    style={styles.textarea}
                    placeholder="Message or special requirements (optional)"
                    multiline
                    value={formData.message}
                    onChangeText={setFormData({ ...formData, message: Text })}
                  />
                  <View style={styles.modalFooter}>
                    <TouchableOpacity onPress={handleSubmit} style={styles.submitBtn}>
                      <Text style={styles.submitBtnText}>{bookingLoading ? 'Submitting…' : 'Book Service'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleCancel} style={styles.cancelBtn}>
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}}

            {/* Reviews */ 
            {showReviews && (
              <View style={styles.reviewsSection}>
                <Text style={styles.reviewsTitle}>Reviews & Ratings</Text>
                {reviews.length > 0 ? (
                  reviews.map((r: any, i: number) => (
                    <View key={i} style={styles.reviewItem}>
                      <View style={styles.reviewerInfo}>
                        <RemoteImage
                          uri={r.user?.profile_picture}
                          style={styles.reviewerAvatar}
                        />
                        <View>
                          <Text style={styles.reviewerName}>{r.user?.username || 'Anonymous'}</Text>
                          <View style={styles.reviewStars}>
                            {renderStarsForRating(r.rating)}
                          </View>
                        </View>
                      </View>
                      <Text style={styles.reviewText}>{r.comment}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noReviews}>No reviews yet. Be the first to review!</Text>
                )}
              </View>
            )}}
          </View>
        )}}

        {/* Action Buttons at bottom */ 
        <View style={styles.bottomActions}>
          {service?.provider?.is_verified && (
            <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(tabs)/booking-detail', { from: 'service-detail', serviceId: service.id })}>
              <Text style={styles.actionBtnText}>Message Provider</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.actionBtn2} onPress={() => setShowBooking(true)}>
            <Text style={styles.actionBtn2Text}>Book Service</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
  },
  providerHeader: {
    padding: 20,
    borderRadius: Radius.lg,
    marginBottom: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  providerAvatarLarge: {
    width: 80,
    height: 80,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerInfoLarge: {
    marginLeft: 16,
    flex: 1,
  },
  providerNameLarge: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  providerCityLarge: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  ratingBoxLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  ratingTextLarge: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: '600',
  },
  gallery: {
    marginBottom: 20,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  galleryImage: {
    width: '100%',
    height: 200,
    borderRadius: Radius.lg,
  },
  detailsSection: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 16,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  specItem: {
    flex: 1,
    minWidth: 120,
  },
  specKey: {
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  specValue: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '600',
  },
  priceSection: {
    marginTop: 8,
  },
  bookNowBtn: {
    backgroundColor: actionButtonStyles.accept.background,
    borderColor: actionButtonStyles.accept.borderColor,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 2,
  },
  bookNowText: {
    color: actionButtonStyles.accept.color,
    fontSize: 14,
    fontWeight: 'bold',
  },
  sectionDivider: {
    height: 1,
    width: '100%',
    backgroundColor: Colors.borderLight,
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  bookingModal: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginHorizontal: 20,
  },
  modalContainer: {
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 50,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    color: Colors.text,
    marginBottom: 12,
    fontSize: 14,
    backgroundColor: Colors.background,
  },
  textarea: {
    height: 80,
    minHeight: 80,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    color: Colors.text,
    marginBottom: 12,
    fontSize: 14,
    backgroundColor: Colors.background,
  },
  dateTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  labelText: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  valueText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: actionButtonStyles.accept.background,
    borderColor: actionButtonStyles.accept.borderColor,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: Radius.md,
    marginRight: 8,
    alignItems: 'center',
  },
  submitBtnText: {
    color: actionButtonStyles.accept.color,
    fontSize: 13,
    fontWeight: 'bold',
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  bottomActions: {
    padding: 20,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  actionBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginRight: 12,
  },
  actionBtn2: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  actionBtn2Text: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  loadingText: {
    color: Colors.textSecondary,
    marginTop: 10,
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  modal: {
    margin: 0,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  reviewItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  reviewerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  reviewerName: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '600',
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  noReviews: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 20,
  },
});")