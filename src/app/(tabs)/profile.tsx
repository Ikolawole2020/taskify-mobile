import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  SafeAreaView, 
  ActivityIndicator, 
  ScrollView,
  TextInput,
  Switch,
  Modal,
  Alert,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import VerifiedBadge from '../../components/VerifiedBadge';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../../lib/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../lib/auth';
import { Colors } from '../../constants/theme';
import { useTheme } from '../../lib/theme-context';
import RemoteImage from '../../components/RemoteImage';

export default function ProfileScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user: authUser, refreshUser, logout: authLogout } = useAuth();
  const { mode, toggleMode } = useTheme();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  // Bumped after each successful upload so the avatar fetches a fresh (uncached) copy
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [isBnfAdmin, setIsBnfAdmin] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Pick + upload a profile picture (expo-image-picker; graceful if missing)
  const changeProfilePicture = async () => {
    try {
      const ImagePicker = require('expo-image-picker');
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Allow photo library access to set a profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];
      setUploadingPhoto(true);

      const formData = new FormData();
      if (Platform.OS === 'web') {
        // On web the picker returns a blob: URI — convert it to a real File
        // so the multipart body is formed correctly (RN's {uri} shape is
        // native-only and sends an empty field in browsers).
        const blob = await (await fetch(asset.uri)).blob();
        formData.append('profile_picture', new File([blob], asset.fileName || 'profile.jpg', {
          type: asset.mimeType || 'image/jpeg',
        }));
      } else {
        // @ts-ignore — RN FormData file shape
        formData.append('profile_picture', {
          uri: asset.uri,
          name: asset.fileName || 'profile_picture.jpg',
          type: asset.mimeType || 'image/jpeg',
        });
      }
      // NOTE: no manual Content-Type — axios/RN adds the multipart boundary
      const res = await API.patch('me/', formData);
      // Update BOTH the local user (what this screen renders) and the auth context
      setUser(res.data);
      setAvatarVersion((v) => v + 1);
      await refreshUser();
      setPhotoMsg({ type: 'ok', text: 'Profile picture updated.' });
    } catch (error: any) {
      setPhotoMsg({ type: 'err', text: getApiErrorMessage(error, 'Failed to upload picture.') });
    } finally {
      setUploadingPhoto(false);
    }
  };
  const [user, setUser] = useState<any>(null);
  const [provider, setProvider] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [availability, setAvailability] = useState(true);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    bio: '',
    city: 'Lagos',
    years_of_experience: '0',
  });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      
      // Fetch authenticated user from live backend endpoint (/me/)
      const userRes = await API.get('me/');
      const currentUser = userRes.data;
      setUser(currentUser);

      setFormData({
        first_name: currentUser.first_name || '',
        last_name: currentUser.last_name || '',
        phone_number: currentUser.phone_number || '',
        bio: '',
        city: 'Lagos',
        years_of_experience: '0',
      });

      // If user is a service provider, fetch provider details
      if (currentUser.role === 'PROVIDER') {
        const provRes = await API.get('me/provider/').catch(() => ({ data: null }));
        if (provRes.data) {
          setProvider(provRes.data);
          setAvailability(Boolean(provRes.data.is_available));
          setFormData((prev) => ({
            ...prev,
            bio: provRes.data.bio || '',
            city: provRes.data.city || 'Lagos',
            years_of_experience: provRes.data.years_of_experience?.toString() || '0',
          }));
        }
      }
    } catch (error) {
      console.warn('Error fetching live profile from database:', error);
      setMessage('Failed to load profile data from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    AsyncStorage.getItem('bnf_admin').then(v => setIsBnfAdmin(v === 'true'));
  }, []);

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (message) setMessage('');
  };

  const handleSubmit = async () => {
    setSaving(true);
    setMessage('');

    try {
      const payload = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone_number: formData.phone_number,
      };

      const userRes = await API.patch('me/', payload);
      setUser(userRes.data);

      if (user?.role === 'PROVIDER') {
        const provRes = await API.patch('me/provider/', {
          bio: formData.bio,
          city: formData.city,
          years_of_experience: Number(formData.years_of_experience),
        });
        setProvider(provRes.data);
      }

      setMessage('Profile updated successfully!');
      setEditing(false);
    } catch (error) {
      console.warn('Failed to update profile:', error);
      setMessage('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteAccount = async () => {
    setDeleting(true);
    try {
      await API.delete('me/');
      await tokenStorage.clearTokens();
      router.replace('/register');
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Failed to delete account.'));
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleLogout = async () => {
    await authLogout();
    router.replace('/');
  };

  const toggleAvailability = async (next: boolean) => {
    setTogglingAvailability(true);
    try {
      const res = await API.patch('me/provider/', { is_available: next });
      setAvailability(Boolean(res.data?.is_available ?? next));
      setProvider((prev: any) => (prev ? { ...prev, is_available: res.data?.is_available ?? next } : prev));
    } catch (error) {
      console.warn('Failed to update availability:', error);
    } finally {
      setTogglingAvailability(false);
    }
  };

  const getInitials = () => {
    const name = `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username || 'U';
    return name
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>My Profile</Text>
            <Text style={styles.headerSubtitle}>Database Account Overview</Text>
          </View>
          {!editing && user && (
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => router.push('/help' as any)}
              >
                <Ionicons name="help-circle-outline" size={20} color={Colors.blueLight} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.editButton} onPress={() => setEditing(true)}>
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {message ? (
          <View style={[styles.messageBox, message.includes('success') ? styles.successBox : styles.errorBox]}>
            <Text style={styles.messageText}>{message}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color="#F97316" style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* User Card */}
            <View style={styles.profileCard}>
              <TouchableOpacity
                onPress={changeProfilePicture}
                disabled={uploadingPhoto}
                style={{ position: 'relative' }}
              >
                <RemoteImage
                  uri={user?.profile_picture}
                  version={avatarVersion}
                  style={styles.avatarCircle}
                  fallback={<Text style={styles.avatarText}>{getInitials()}</Text>}
                />
                <View style={styles.cameraBadge}>
                  {uploadingPhoto ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Ionicons name="camera-outline" size={14} color="#ffffff" />
                  )}
                </View>
              </TouchableOpacity>
              <View style={styles.userInfo}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user?.first_name || user?.last_name
                      ? `${user.first_name} ${user.last_name}`.trim()
                      : user?.username}
                  </Text>
                  {user?.role === 'PROVIDER' && provider?.is_verified ? (
                    <VerifiedBadge />
                  ) : null}
                </View>
                <Text style={styles.userEmail}>@{user?.username} · {user?.role || 'CUSTOMER'}</Text>
              </View>
            </View>

            {photoMsg && (
              <TouchableOpacity
                onPress={() => setPhotoMsg(null)}
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: 10,
                  backgroundColor: photoMsg.type === 'ok' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                  borderWidth: 1,
                  borderColor: photoMsg.type === 'ok' ? Colors.emerald : Colors.danger,
                }}
              >
                <Text style={{ color: photoMsg.type === 'ok' ? Colors.emerald : Colors.danger, fontSize: 13, fontWeight: '600' }}>
                  {photoMsg.text}
                </Text>
              </TouchableOpacity>
            )}

            {/* Settings */}
            <View style={styles.settingsCard}>
              <Text style={styles.settingsTitle}>SETTINGS</Text>

              {/* Dark Mode Toggle */}
              <View style={styles.settingsRow}>
                <Ionicons
                  name={mode === 'dark' ? 'moon-outline' : 'sunny-outline'}
                  size={18}
                  color={Colors.blue}
                />
                <Text style={styles.settingsLabel}>Dark Mode</Text>
                <Switch
                  value={mode === 'dark'}
                  onValueChange={toggleMode}
                  trackColor={{ false: Colors.border, true: Colors.blue }}
                  thumbColor="#ffffff"
                />
              </View>


              {(isBnfAdmin || user?.is_staff || user?.is_superuser) && (
                <TouchableOpacity
                  style={styles.settingsRow}
                  onPress={() => router.push('/admin' as any)}
                >
                  <Ionicons name="shield-outline" size={18} color={Colors.rose} />
                  <Text style={styles.settingsLabel}>Admin Panel</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}

              {/* Help Center Link */}
              <TouchableOpacity
                style={styles.settingsRow}
                onPress={() => router.push('/help' as any)}
              >
                <Ionicons name="help-circle-outline" size={18} color={Colors.emerald} />
                <Text style={styles.settingsLabel}>Help Center & FAQ</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </TouchableOpacity>

              {/* Provider Verification */}
              {user?.role === 'PROVIDER' && provider && provider.verification_status !== 'APPROVED' && (
                <TouchableOpacity
                  style={styles.settingsRow}
                  onPress={() => router.push('/verify-provider' as any)}
                >
                  <Ionicons name="shield-checkmark-outline" size={18} color={Colors.blue} />
                  <Text style={styles.settingsLabel}>
                    {provider.verification_status === 'PENDING'
                      ? 'Verification under review…'
                      : provider.verification_status === 'REJECTED'
                        ? 'Verification rejected — resubmit'
                        : 'Get Verified (ID check)'}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}

              {/* Payout Account */}
              {user?.role === 'PROVIDER' && (
                <TouchableOpacity
                  style={styles.settingsRow}
                  onPress={() => router.push('/payout-setup' as any)}
                >
                  <Ionicons name="wallet-outline" size={18} color={Colors.emerald} />
                  <Text style={styles.settingsLabel}>
                    {provider?.payout_ready
                      ? `Payout: ${provider.bank_name || 'Bank'} `
                      : 'Set up payout account'}
                  </Text>
                  {provider?.payout_ready ? (
                    <Ionicons name="checkmark-circle" size={16} color={Colors.emerald} />
                  ) : (
                    <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                  )}
                </TouchableOpacity>
              )}
            </View>
            {user?.role === 'PROVIDER' && provider && (
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>
                    {provider.average_rating > 0 ? Number(provider.average_rating).toFixed(1) : 'New'}
                  </Text>
                  <Text style={styles.statLabel}>Rating</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{provider.total_jobs_completed || 0}</Text>
                  <Text style={styles.statLabel}>Jobs Done</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{provider.total_reviews || 0}</Text>
                  <Text style={styles.statLabel}>Reviews</Text>
                </View>
              </View>
            )}

            {/* Availability Toggle (Providers only) */}
            {user?.role === 'PROVIDER' && (
              <View style={styles.availabilityCard}>
                <View style={styles.availabilityText}>
                  <Text style={styles.availabilityTitle}>
                    {availability ? 'Available for work' : 'Currently unavailable'}
                  </Text>
                  <Text style={styles.availabilitySub}>
                    {availability
                      ? 'Customers can book your services'
                      : 'You will not appear in active search results'}
                  </Text>
                </View>
                <Switch
                  value={availability}
                  onValueChange={toggleAvailability}
                  disabled={togglingAvailability}
                  trackColor={{ false: Colors.slate800, true: Colors.emerald }}
                  thumbColor="#ffffff"
                />
              </View>
            )}

            {/* View or Edit Mode */}
            {!editing ? (
              <View style={styles.card}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoVal}>{user?.email || '—'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Phone</Text>
                  <Text style={styles.infoVal}>{user?.phone_number || '—'}</Text>
                </View>

                {user?.role === 'PROVIDER' && (
                  <>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>City</Text>
                      <Text style={styles.infoVal}>{provider?.city || 'Lagos'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Experience</Text>
                      <Text style={styles.infoVal}>{provider?.years_of_experience || 0} year(s)</Text>
                    </View>
                    <View style={{ paddingTop: 10 }}>
                      <Text style={styles.infoLabel}>Bio</Text>
                      <Text style={[styles.infoVal, { marginTop: 4, lineHeight: 18 }]}>
                        {provider?.bio || 'No bio added yet.'}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            ) : (
              <View style={styles.card}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>FIRST NAME</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.first_name}
                    onChangeText={(val) => handleChange('first_name', val)}
                    placeholder="First name"
                    placeholderTextColor="#64748b"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>LAST NAME</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.last_name}
                    onChangeText={(val) => handleChange('last_name', val)}
                    placeholder="Last name"
                    placeholderTextColor="#64748b"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>PHONE NUMBER</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.phone_number}
                    onChangeText={(val) => handleChange('phone_number', val)}
                    placeholder="Phone number"
                    placeholderTextColor="#64748b"
                  />
                </View>

                {user?.role === 'PROVIDER' && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>CITY</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.city}
                        onChangeText={(val) => handleChange('city', val)}
                        placeholder="City"
                        placeholderTextColor="#64748b"
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>YEARS OF EXPERIENCE</Text>
                      <TextInput
                        style={styles.input}
                        value={formData.years_of_experience}
                        onChangeText={(val) => handleChange('years_of_experience', val)}
                        keyboardType="numeric"
                        placeholder="Years"
                        placeholderTextColor="#64748b"
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>BIO</Text>
                      <TextInput
                        style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                        value={formData.bio}
                        onChangeText={(val) => handleChange('bio', val)}
                        multiline
                        placeholder="Tell customers about your expertise..."
                        placeholderTextColor="#64748b"
                      />
                    </View>
                  </>
                )}

                <View style={styles.editActionRow}>
                  <TouchableOpacity 
                    style={styles.saveBtn} 
                    onPress={handleSubmit}
                    disabled={saving}
                  >
                    <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.cancelBtn} 
                    onPress={() => setEditing(false)}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Provider Dashboard Button */}
            {user?.role === 'PROVIDER' && (
              <TouchableOpacity
                style={styles.dashboardBtn}
                onPress={() => router.push('/(tabs)/dashboard')}
              >
                <View style={styles.dashboardBtnIcon}>
                  <Ionicons name="speedometer-outline" size={20} color={Colors.blueLight} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.dashboardBtnTitle}>Provider Dashboard</Text>
                  <Text style={styles.dashboardBtnSubtitle}>Manage services and track earnings</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}

            {/* Danger Zone */}
            <View style={styles.dangerZone}>
              <View>
                <Text style={styles.dangerTitle}>Danger Zone</Text>
                <Text style={styles.dangerSub}>Permanently delete your account & data</Text>
              </View>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => setShowDeleteModal(true)}>
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>

            {/* Logout Button */}
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={18} color="#f43f5e" />
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          </>
        )}

      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal animationType="fade" transparent={true} visible={showDeleteModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Account?</Text>
            <Text style={styles.modalSubtitle}>This action cannot be undone. All your bookings and data will be removed.</Text>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelModalBtn} onPress={() => setShowDeleteModal(false)}>
                <Text style={{ color: Colors.text, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmDeleteBtn} onPress={confirmDeleteAccount} disabled={deleting}>
                <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>{deleting ? 'Deleting...' : 'Yes, Delete'}</Text>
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
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  editButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  messageBox: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  successBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  messageText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '500',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  cameraBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userInfo: {
    marginLeft: 14,
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  userEmail: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  infoLabel: {
    color: '#94a3b8',
    fontSize: 13,
  },
  infoVal: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#cbd5e1',
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#ffffff',
  },
  editActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  cancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#94a3b8',
    fontWeight: '600',
    fontSize: 13,
  },
  availabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  availabilityText: { flex: 1, marginRight: 12 },
  availabilityTitle: { fontSize: 14, fontWeight: '800', color: Colors.text },
  availabilitySub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  dashboardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  dashboardBtnIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardBtnTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  dashboardBtnSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  dangerZone: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(225, 29, 72, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.2)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  dangerTitle: {
    color: '#f43f5e',
    fontSize: 14,
    fontWeight: 'bold',
  },
  dangerSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  deleteBtn: {
    backgroundColor: '#e11d48',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  deleteBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
  },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: 16,
    marginBottom: 4,
  },
  helpText: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  settingsTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: Colors.textLight,
    marginBottom: 10,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  settingsLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text },
  logoutText: {
    color: '#f43f5e',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelModalBtn: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmDeleteBtn: {
    flex: 1,
    backgroundColor: '#e11d48',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
});