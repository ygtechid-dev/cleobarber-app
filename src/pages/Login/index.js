/* eslint-disable prettier/prettier */
import React, { useState } from 'react';
import { 
  ActivityIndicator, 
  StyleSheet, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  View, 
  ScrollView,
  Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const Login = ({navigation}) => {
  const { theme } = useTheme();
  const [inputan, setInput] = useState({
    handphone: "",
    otp: "",
  });
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Format nomor telepon ke format internasional
  const formatPhoneNumber = (phone) => {
    // Hapus semua karakter non-digit
    let cleaned = phone.replace(/\D/g, '');
    
    // Jika dimulai dengan 0, ganti dengan 62
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    }
    // Jika belum dimulai dengan 62, tambahkan 62
    else if (!cleaned.startsWith('62')) {
      cleaned = '62' + cleaned;
    }
    
    return cleaned;
  };

  // Kirim OTP via WhatsApp
  const handleSendOTP = async () => {
    setLoading(true);

    // Validasi input
    if (!inputan.handphone) {
      Alert.alert('Error', 'Silahkan input nomor handphone');
      setLoading(false);
      return;
    }

    try {
      const formattedPhone = formatPhoneNumber(inputan.handphone);
      
      // Kirim request ke backend untuk generate dan kirim OTP
      const response = await axios.post(`${API_URL}/api/send-otp`, {
        phone: formattedPhone
      });

      console.log('Response send OTP:', response.data);

      if (response.data.success) {
        setOtpSent(true);
        setCountdown(60); // Set countdown 60 detik
        
        // Timer countdown
        const timer = setInterval(() => {
          setCountdown(prev => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);

        Alert.alert('Sukses', 'Kode OTP telah dikirim ke WhatsApp Anda');
      } else {
        Alert.alert('Error', response.data.message || 'Gagal mengirim OTP');
      }
      setLoading(false);
    } catch (error) {
      console.error('Error sending OTP:', error.response.data);
      setLoading(false);

      if (error.response && error.response.data) {
        Alert.alert('Error', error.response.data.message || 'Terjadi kesalahan saat mengirim OTP');
      } else {
        Alert.alert('Error', 'Tidak dapat terhubung ke server');
      }
    }
  };

  // Verifikasi OTP dan Login
  const handleVerifyOTP = async () => {
    setLoading(true);

    // Validasi input
    if (!inputan.otp) {
      Alert.alert('Error', 'Silahkan input kode OTP');
      setLoading(false);
      return;
    }

    try {
      const formattedPhone = formatPhoneNumber(inputan.handphone);
      
      // Kirim request ke backend untuk verifikasi OTP
      const response = await axios.post(`${API_URL}/api/verify-otp`, {
        phone: formattedPhone,
        otp: inputan.otp
      });

      console.log('Response verify OTP:', response.data);

      if (response.data.success) {
        // Generate token
        const prefix = 'TKN';
        const uniquenumber = Math.floor(Math.random() * 1000000);
        const token = prefix + uniquenumber;

        // Simpan data user dan token
        const userData = JSON.stringify(response.data.user);
        await AsyncStorage.setItem('@token', token);
        await AsyncStorage.setItem('@dataSelf', userData);

        // Jika remember me dicentang
        if (rememberMe) {
          await AsyncStorage.setItem('@rememberMe', 'true');
          await AsyncStorage.setItem('@savedPhone', inputan.handphone);
        } else {
          await AsyncStorage.removeItem('@rememberMe');
          await AsyncStorage.removeItem('@savedPhone');
        }

        setLoading(false);
        
        // Navigate ke Home
        navigation.replace('HomeWithTabs');
      } else {
        Alert.alert('Error', response.data.message || 'Kode OTP salah');
        setLoading(false);
      }

    } catch (error) {
      console.error('Error during verification:', error);
      setLoading(false);

      if (error.response && error.response.data) {
        Alert.alert('Error', error.response.data.message || 'Terjadi kesalahan saat verifikasi');
      } else {
        Alert.alert('Error', 'Tidak dapat terhubung ke server');
      }
    }
  };

  const styles = createStyles(theme);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sign In</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Welcome Text */}
      <View style={styles.welcomeContainer}>
        <Text style={styles.welcomeText}>Halo, Selamat Datang 👋</Text>
        <Text style={styles.subtitleText}>
          {otpSent ? 'Masukkan kode OTP yang dikirim ke WhatsApp' : 'Masukkan nomor WhatsApp Anda'}
        </Text>
      </View>

      {/* Form Container */}
      <View style={styles.formContainer}>
        {/* Nomor Handphone Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Nomor WhatsApp</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: 08123456789"
            placeholderTextColor={theme.colors.placeholder}
            keyboardType="phone-pad"
            value={inputan.handphone}
            onChangeText={(e) => setInput({ ...inputan, handphone: e })}
            editable={!otpSent}
          />
          {otpSent && (
            <Text style={styles.helperText}>
              Kode OTP dikirim ke: {formatPhoneNumber(inputan.handphone)}
            </Text>
          )}
        </View>

        {/* OTP Input (tampil jika OTP sudah dikirim) */}
        {otpSent && (
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Kode OTP</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan 6 digit kode OTP"
              placeholderTextColor={theme.colors.placeholder}
              keyboardType="number-pad"
              maxLength={6}
              value={inputan.otp}
              onChangeText={(e) => setInput({ ...inputan, otp: e })}
            />
            
            {/* Resend OTP */}
            <View style={styles.resendContainer}>
              {countdown > 0 ? (
                <Text style={styles.countdownText}>
                  Kirim ulang dalam {countdown} detik
                </Text>
              ) : (
                <TouchableOpacity onPress={handleSendOTP}>
                  <Text style={styles.resendText}>Kirim Ulang Kode OTP</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Remember Me */}
        {/* {otpSent && (
          <View style={styles.optionsContainer}>
            <TouchableOpacity 
              style={styles.rememberContainer}
              onPress={() => setRememberMe(!rememberMe)}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                {rememberMe && <Icon name="checkmark" size={16} color="#fff" />}
              </View>
              <Text style={styles.rememberText}>Ingat Saya</Text>
            </TouchableOpacity>
          </View>
        )} */}

        {/* Action Button */}
        {loading ? (
          <ActivityIndicator size="large" color={theme.colors.success} style={styles.loader} />
        ) : (
          <TouchableOpacity 
            style={styles.signInButton} 
            onPress={otpSent ? handleVerifyOTP : handleSendOTP}
          >
            <Text style={styles.signInButtonText}>
              {otpSent ? 'Verifikasi & Masuk' : 'Kirim Kode OTP'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Change Number (jika OTP sudah dikirim) */}
        {/* {otpSent && (
          <TouchableOpacity 
            style={styles.changeNumberButton}
            onPress={() => {
              setOtpSent(false);
              setInput({ handphone: inputan.handphone, otp: '' });
              setCountdown(0);
            }}
          >
            <Text style={styles.changeNumberText}>Ganti Nomor WhatsApp</Text>
          </TouchableOpacity>
        )} */}

        {/* Divider */}
        <View style={styles.dividerContainer}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>Atau</Text>
          <View style={styles.divider} />
        </View>

        {/* Sign Up Link */}
        <View style={styles.signUpContainer}>
          <Text style={styles.signUpText}>Belum Punya Akun? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.signUpLink}>Daftar Disini</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

export default Login;

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.colors.text,
  },
  placeholder: {
    width: 40,
  },
  welcomeContainer: {
    paddingHorizontal: 30,
    marginTop: 20,
    marginBottom: 40,
  },
  welcomeText: {
    fontSize: 25,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 10,
  },
  subtitleText: {
    fontSize: 16,
    color: theme.colors.textTertiary,
  },
  formContainer: {
    paddingHorizontal: 30,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: theme.colors.textTertiary,
    marginBottom: 10,
  },
  input: {
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.colors.text,
  },
  helperText: {
    fontSize: 12,
    color: theme.colors.success,
    marginTop: 8,
  },
  resendContainer: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  resendText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  countdownText: {
    fontSize: 14,
    color: theme.colors.textTertiary,
  },
  optionsContainer: {
    marginBottom: 20,
  },
  rememberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: theme.colors.border,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  rememberText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  loader: {
    marginVertical: 20,
  },
  signInButton: {
    backgroundColor: theme.colors.text,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 15,
  },
  signInButtonText: {
    color: theme.colors.background,
    fontSize: 16,
    fontWeight: '600',
  },
  changeNumberButton: {
    alignItems: 'center',
    marginBottom: 30,
  },
  changeNumberText: {
    fontSize: 14,
    color: theme.colors.error,
    fontWeight: '500',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 14,
    color: theme.colors.textTertiary,
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  signUpText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  signUpLink: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '600',
  },
});