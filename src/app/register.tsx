import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { sendCodeEmail } from '../lib/email';
import { Colors } from '../constants/theme';

export default function RegisterScreen() {
  const styles = getStyles();
  const router = useRouter();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone_number: '',
    role: 'CUSTOMER',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (error) setError('');
  };

  const handleRoleSelect = (role: string) => {
    setFormData({ ...formData, role });
  };

  const handleSubmit = async () => {
    // Basic validation
    if (!formData.username || !formData.email || !formData.password) {
      setError('Please fill in all required fields (username, email, password).');
      return;
    }
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      // 1. Register user on backend
      const res = await API.post('register/', formData);

      // 2. Extract verification code
      const verificationCode = String(res.data.verification_code);

      // 3. Send verification email (works on native + web)
      const result = await sendCodeEmail(
        formData.email,
        formData.first_name || formData.username,
        verificationCode
      );
      if (!result?.ok) {
        // Account exists — user can still verify via the Resend button next screen
        setError(
          `Account created, but the email could not be sent${result?.detail ? ` (${result.detail})` : ''}. Tap Resend Code on the next screen.`
        );
      }

      setSuccess(true);
      setTimeout(() => {
        router.push({
          pathname: '/verify',
          params: { email: formData.email, code: verificationCode },
        });
      }, 1500);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  // Password Strength Logic
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { label: '', color: 'transparent', width: '0%' };
    if (pass.length < 6) return { label: 'Weak', color: '#f43f5e', width: '33%' };
    if (pass.length < 10) return { label: 'Medium', color: '#f59e0b', width: '66%' };
    return { label: 'Strong', color: '#10b981', width: '100%' };
  };

  const strength = getPasswordStrength(formData.password);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Background Glow */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Ionicons name="sparkles" size={26} color={Colors.blue} />
          </View>
          <Text style={styles.logoText}>
            Book<Text style={styles.orange}>N</Text>fix
          </Text>
          <Text style={styles.title}>Create Your Account</Text>
          <Text style={styles.subtitle}>
            Connect with verified artisans or offer your professional services
          </Text>
        </View>

        <View style={styles.card}>
          {/* Success Alert */}
          {success && (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={16} color="#a7f3d0" />
              <Text style={styles.successText}>Account created & email sent! Redirecting...</Text>
            </View>
          )}

          {/* Error Alert */}
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#fecdd3" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Role Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>I WANT TO</Text>
            <View style={styles.roleContainer}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleRoleSelect('CUSTOMER')}
                style={[styles.roleButton, formData.role === 'CUSTOMER' && styles.roleButtonActive]}
              >
                <View style={styles.roleRow}>
                  <Text style={{ fontSize: 20 }}>🔍</Text>
                  <View style={[styles.radioCircle, formData.role === 'CUSTOMER' && styles.radioActive]}>
                    {formData.role === 'CUSTOMER' && <View style={styles.radioInner} />}
                  </View>
                </View>
                <Text style={styles.roleTitle}>Hire Services</Text>
                <Text style={styles.roleDesc}>Book skilled artisans</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleRoleSelect('PROVIDER')}
                style={[styles.roleButton, formData.role === 'PROVIDER' && styles.roleButtonActive]}
              >
                <View style={styles.roleRow}>
                  <Text style={{ fontSize: 20 }}>🛠️</Text>
                  <View style={[styles.radioCircle, formData.role === 'PROVIDER' && styles.radioActive]}>
                    {formData.role === 'PROVIDER' && <View style={styles.radioInner} />}
                  </View>
                </View>
                <Text style={styles.roleTitle}>Offer Services</Text>
                <Text style={styles.roleDesc}>Earn from your skills</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Username & Email */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>USERNAME *</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={16} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="johndoe"
                  placeholderTextColor={Colors.textMuted}
                  value={formData.username}
                  onChangeText={(val) => handleChange('username', val)}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>EMAIL *</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={16} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="john@example.com"
                  placeholderTextColor={Colors.textMuted}
                  value={formData.email}
                  onChangeText={(val) => handleChange('email', val)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>
          </View>

          {/* First & Last Name */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>FIRST NAME</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="person-add-outline" size={16} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="John"
                  placeholderTextColor={Colors.textMuted}
                  value={formData.first_name}
                  onChangeText={(val) => handleChange('first_name', val)}
                />
              </View>
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>LAST NAME</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="person-add-outline" size={16} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="Doe"
                  placeholderTextColor={Colors.textMuted}
                  value={formData.last_name}
                  onChangeText={(val) => handleChange('last_name', val)}
                />
              </View>
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>PHONE NUMBER</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="call-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="+234 800 000 0000"
                placeholderTextColor={Colors.textMuted}
                value={formData.phone_number}
                onChangeText={(val) => handleChange('phone_number', val)}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>PASSWORD *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="At least 8 characters"
                placeholderTextColor={Colors.textMuted}
                value={formData.password}
                onChangeText={(val) => handleChange('password', val)}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={Colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            {/* Strength Bar */}
            {formData.password ? (
              <View style={{ marginTop: 6 }}>
                <View style={styles.strengthBarBg}>
                  <View
                    style={[
                      styles.strengthBarFill,
                      { width: strength.width as any, backgroundColor: strength.color },
                    ]}
                  />
                </View>
                <Text style={styles.strengthText}>
                  Strength:{' '}
                  <Text style={{ color: '#fff', fontWeight: '600' }}>{strength.label}</Text>
                </Text>
              </View>
            ) : null}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>Create Account</Text>
                <Ionicons name="arrow-forward" size={18} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>

          {/* Terms & Conditions Notice */}
          <View style={styles.termsRow}>
            <Text style={styles.termsText}>By creating an account you agree to our </Text>
            <TouchableOpacity onPress={() => router.push('/terms' as any)}>
              <Text style={styles.termsLink}>Terms & Conditions</Text>
            </TouchableOpacity>
          </View>

          {/* Footer Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/login')}>
              <Text style={styles.linkText}>Log in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  glowTop: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
  } as any,
  glowBottom: {
    position: 'absolute',
    bottom: -80,
    left: -80,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
  } as any,
  scrollContainer: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  orange: {
    color: Colors.primary,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 24,
    padding: 20,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(6, 78, 59, 0.8)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  successText: {
    color: '#a7f3d0',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(136, 19, 55, 0.8)',
    borderColor: 'rgba(244, 63, 94, 0.4)',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#fecdd3',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textLight,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  roleContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  roleButton: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 12,
  },
  roleButtonActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    borderColor: Colors.blue,
  },
  roleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  radioCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: Colors.blueLight,
    backgroundColor: Colors.blue,
  },
  radioInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  roleTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  roleDesc: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.text,
  },
  eyeButton: {
    paddingHorizontal: 4,
  },
  strengthBarBg: {
    height: 4,
    backgroundColor: '#1e293b',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  strengthBarFill: {
    height: '100%',
  },
  strengthText: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'right',
    marginTop: 4,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
    shadowColor: Colors.blue,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 16,
  },
  termsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 },
  termsText: { fontSize: 11, color: Colors.textSecondary },
  termsLink: { fontSize: 11, fontWeight: '700', color: Colors.blueLight },
  footerText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  linkText: {
    color: Colors.blueLight,
    fontSize: 13,
    fontWeight: '700',
  },
});