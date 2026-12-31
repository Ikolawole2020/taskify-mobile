import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../lib/api';
import { Colors } from '../constants/theme';
import CategoryPicker from '../components/CategoryPicker';

export default function ServiceCreateScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    price: '',
    description: '',
    duration_hours: '1',
    is_active: true,
  });
  const [categories, setCategories] = useState<any[]>([]);
  const [catPickerOpen, setCatPickerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const token = await tokenStorage.getAccessToken();
        if (!token) {
          router.replace('/login');
          return;
        }

        const res = await API.get('categories/');
        setCategories(res.data || []);

        // Load existing service for edit
        if (isEdit) {
          const serviceRes = await API.get(`services/${id}/`);
          const s = serviceRes.data;
          setFormData({
            title: s.title || '',
            category: s.category ? String(s.category.id || s.category) : '',
            price: s.price ? String(s.price) : '',
            description: s.description || '',
            duration_hours: s.duration_hours ? String(s.duration_hours) : '1',
            is_active: s.is_active !== false,
          });
        }
      } catch (error) {
        console.warn('Init error:', error);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [id, isEdit]);

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      setError('Please enter a service title.');
      return;
    }
    if (!formData.category) {
      setError('Please select a service category.');
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      setError('Please set a valid price greater than zero.');
      return;
    }
    if (!formData.description.trim()) {
      setError('Please provide a detailed description.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        price: Number(formData.price),
        duration_hours: Number(formData.duration_hours) || 1,
        category_id: formData.category,
        is_active: formData.is_active,
      };

      if (isEdit) {
        await API.patch(`services/${id}/`, payload);
      } else {
        await API.post('services/', payload);
      }

      // Show an in-app confirmation (more reliable than a native Alert here)
      // and let the user continue via the button.
      setDone(true);
    } catch (err: any) {
      setError(
        getApiErrorMessage(err, isEdit ? 'Failed to update service.' : 'Failed to create service listing.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <View style={styles.container}>
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={64} color={Colors.emerald} />
          </View>
          <Text style={styles.successTitle}>
            {isEdit ? 'Service Updated! 🎉' : 'Service Created! 🎉'}
          </Text>
          <Text style={styles.successSubtitle}>
            {isEdit
              ? 'Your service listing has been updated.'
              : 'Your service is now live and ready to receive bookings.'}
          </Text>
          <TouchableOpacity
            style={styles.successBtn}
            onPress={() => router.replace('/provider-services' as any)}
          >
            <Text style={styles.successBtnText}>View My Services</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.successLink} onPress={() => router.replace('/(tabs)/dashboard')}>
            <Text style={styles.successLinkText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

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
        <Text style={styles.headerTitle} numberOfLines={1}>
          {isEdit ? 'Edit Service' : 'Create New Service'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Error */}
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#fecdd3" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            {/* Title */}
            <Text style={styles.label}>SERVICE TITLE *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="pricetag-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Complete Split AC Maintenance"
                placeholderTextColor={Colors.textMuted}
                value={formData.title}
                onChangeText={(val) => {
                  setFormData({ ...formData, title: val });
                  setError('');
                }}
                maxLength={100}
              />
            </View>

            {/* Category Select */}
            <Text style={[styles.label, { marginTop: 14 }]}>CATEGORY *</Text>
            <TouchableOpacity
              style={[styles.inputContainer, styles.catDropdown]}
              activeOpacity={0.7}
              onPress={() => setCatPickerOpen(true)}
            >
              <Text style={styles.catDropdownIcon}>🗂️</Text>
              <Text
                style={[
                  styles.catDropdownText,
                  !formData.category && { color: Colors.textMuted },
                ]}
              >
                {formData.category
                  ? categories.find((c) => String(c.id) === String(formData.category))?.name
                  : 'Choose a category'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
            </TouchableOpacity>

            <CategoryPicker
              visible={catPickerOpen}
              onClose={() => setCatPickerOpen(false)}
              title="Choose a category"
              options={categories.map((c) => ({ id: c.id, name: c.name }))}
              selectedName={
                formData.category
                  ? categories.find((c) => String(c.id) === String(formData.category))?.name
                  : undefined
              }
              onSelect={(opt) => {
                setFormData({ ...formData, category: String(opt.id) });
                setError('');
              }}
            />

            {/* Price & Duration */}
            <View style={styles.row}>
              <View style={[styles.rowItem, { flex: 1 }]}>
                <Text style={styles.label}>PRICE (₦) *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="cash-outline" size={16} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="8500"
                    placeholderTextColor={Colors.textMuted}
                    value={formData.price}
                    onChangeText={(val) => {
                      setFormData({ ...formData, price: val.replace(/[^0-9.]/g, '') });
                      setError('');
                    }}
                    keyboardType="numeric"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>
              <View style={[styles.rowItem, { flex: 1 }]}>
                <Text style={styles.label}>DURATION (HRS)</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="time-outline" size={16} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="1"
                    placeholderTextColor={Colors.textMuted}
                    value={formData.duration_hours}
                    onChangeText={(val) =>
                      setFormData({ ...formData, duration_hours: val.replace(/[^0-9]/g, '') })
                    }
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            {/* Description */}
            <Text style={[styles.label, { marginTop: 14 }]}>DETAILED DESCRIPTION *</Text>
            <View style={[styles.inputContainer, { alignItems: 'flex-start' }]}>
              <Ionicons name="document-text-outline" size={16} color={Colors.textMuted} style={{ marginTop: 10 }} />
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top', paddingVertical: 10 }]}
                placeholder="Describe what is included, tools you bring, or special instructions..."
                placeholderTextColor={Colors.textMuted}
                value={formData.description}
                onChangeText={(val) => {
                  setFormData({ ...formData, description: val });
                  setError('');
                }}
                multiline
              />
            </View>

            {/* Active Toggle */}
            <View style={styles.toggleBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Publish Immediately</Text>
                <Text style={styles.toggleSubtitle}>Visible to customers for booking as soon as saved.</Text>
              </View>
              <Switch
                value={formData.is_active}
                onValueChange={(val) => setFormData({ ...formData, is_active: val })}
                trackColor={{ false: Colors.slate800, true: Colors.blue }}
                thumbColor="#ffffff"
              />
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.submitText}>
                    {isEdit ? 'Update Service Listing' : 'Create Service Listing'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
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
    justifyContent: 'space-between',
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
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.text, flex: 1, textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(136, 19, 55, 0.8)',
    borderColor: 'rgba(244, 63, 94, 0.4)',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: { color: '#fecdd3', fontSize: 13, fontWeight: '500', flex: 1 },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 24,
    padding: 16,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textLight,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  input: { flex: 1, paddingHorizontal: 8, paddingVertical: 10, fontSize: 14, color: Colors.text },
  catDropdown: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  catDropdownIcon: { fontSize: 15, paddingLeft: 4 },
  catDropdownText: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 14,
    color: Colors.text,
    fontWeight: '600',
  },
  row: { flexDirection: 'row', gap: 12, marginTop: 14 },
  rowItem: {},
  toggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
  },
  toggleTitle: { fontSize: 13, fontWeight: '600', color: Colors.text },
  toggleSubtitle: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.blue,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 20,
    shadowColor: Colors.blue,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  cancelText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  successWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
    lineHeight: 18,
  },
  successBtn: {
    backgroundColor: Colors.blue,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  successBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  successLink: {
    marginTop: 14,
    paddingVertical: 8,
  },
  successLinkText: {
    color: Colors.blueLight,
    fontSize: 13,
    fontWeight: '600',
  },
});