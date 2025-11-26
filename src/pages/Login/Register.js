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
  Alert,
  Modal
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const Register = ({navigation}) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const [inputan, setInput] = useState({
    firstName: "",
    lastName: "",
    handphone: "",
    password: "",
    verifpassword: "",
  });
  
  const [loading, setLoading] = useState(false);
  const [hidePassword, setHidePassword] = useState(true);
  const [hideConfirmPassword, setHideConfirmPassword] = useState(true);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    
    // Validasi form
    if (!inputan.firstName || !inputan.lastName || !inputan.handphone || !inputan.password || !inputan.verifpassword) {
      Alert.alert('Error', 'Mohon lengkapi semua field yang diperlukan');
      setLoading(false);
      return;
    }

    if (inputan.password !== inputan.verifpassword) {
      Alert.alert('Error', 'Password dan konfirmasi password tidak sama');
      setLoading(false);
      return;
    }

    if (inputan.password.length < 6) {
      Alert.alert('Error', 'Password minimal 6 karakter');
      setLoading(false);
      return;
    }

    try {
      // Gabungkan nama depan dan belakang
      const fullName = `${inputan.firstName} ${inputan.lastName}`;
      
      // Kirim data ke API
      const response = await axios.post(`${API_URL}/api/register`, {
        name: fullName,
        phone: inputan.handphone,
        password: inputan.password
      });

      console.log('Response registrasi:', response.data);

      if (response.data.success) {
        setLoading(false);
        setShowSuccessModal(true);
      } else {
        Alert.alert('Error', response.data.message || 'Registrasi gagal');
        setLoading(false);
      }

    } catch (error) {
      console.error('Error during registration:', error);
      
      // Handle error response dari server
      if (error.response && error.response.data) {
        Alert.alert('Error', error.response.data.message || 'Terjadi kesalahan saat mendaftar');
      } else {
        Alert.alert('Error', 'Tidak dapat terhubung ke server. Pastikan server berjalan.');
      }
      setLoading(false);
    }
  };

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false);
    navigation.replace('Login');
  };

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Welcome Text */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>Daftar Akun 🔥</Text>
          <Text style={styles.subtitleText}>Silakan Isi Data Dibawah Ini</Text>
        </View>

        {/* Form Container */}
        <View style={styles.formContainer}>
          {/* First Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nama Depan</Text>
            <TextInput
              style={styles.input}
              placeholder="Nama depan"
              placeholderTextColor={theme.colors.textTertiary}
              value={inputan.firstName}
              onChangeText={(e) => setInput({ ...inputan, firstName: e })}
            />
          </View>

          {/* Last Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nama Belakang</Text>
            <TextInput
              style={styles.input}
              placeholder="Nama belakang"
              placeholderTextColor={theme.colors.textTertiary}
              value={inputan.lastName}
              onChangeText={(e) => setInput({ ...inputan, lastName: e })}
            />
          </View>

          {/* Handphone */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nomor Handphone</Text>
            <TextInput
              style={styles.input}
              placeholder="Nomor handphone"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="phone-pad"
              value={inputan.handphone}
              onChangeText={(e) => setInput({ ...inputan, handphone: e })}
            />
          </View>

          {/* Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Password"
                placeholderTextColor={theme.colors.textTertiary}
                secureTextEntry={hidePassword}
                value={inputan.password}
                onChangeText={(e) => setInput({ ...inputan, password: e })}
              />
              <TouchableOpacity 
                onPress={() => setHidePassword(!hidePassword)}
                style={styles.eyeIcon}
              >
                <Icon 
                  name={hidePassword ? "eye-off-outline" : "eye-outline"} 
                  size={24} 
                  color={theme.colors.textSecondary} 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Konfirmasi Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Konfirmasi Password"
                placeholderTextColor={theme.colors.textTertiary}
                secureTextEntry={hideConfirmPassword}
                value={inputan.verifpassword}
                onChangeText={(e) => setInput({ ...inputan, verifpassword: e })}
              />
              <TouchableOpacity 
                onPress={() => setHideConfirmPassword(!hideConfirmPassword)}
                style={styles.eyeIcon}
              >
                <Icon 
                  name={hideConfirmPassword ? "eye-off-outline" : "eye-outline"} 
                  size={24} 
                  color={theme.colors.textSecondary} 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Warning */}
          {inputan.verifpassword !== "" && inputan.verifpassword !== inputan.password && (
            <Text style={styles.errorText}>Password tidak sama</Text>
          )}

          {/* Register Button */}
          {loading ? (
            <ActivityIndicator size="large" color={theme.colors.primary} style={styles.loader} />
          ) : (
            <TouchableOpacity 
              style={[
                styles.registerButton,
                (!inputan.firstName || !inputan.lastName || !inputan.handphone || 
                 !inputan.password || !inputan.verifpassword || 
                 inputan.password !== inputan.verifpassword) && styles.registerButtonDisabled
              ]} 
              onPress={handleRegister}
              disabled={!inputan.firstName || !inputan.lastName || !inputan.handphone || 
                       !inputan.password || !inputan.verifpassword || 
                       inputan.password !== inputan.verifpassword}
            >
              <Text style={styles.registerButtonText}>Buat Akun</Text>
            </TouchableOpacity>
          )}

          {/* Login Link */}
          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>Sudah Punya Akun? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Log In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseSuccessModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Success Icon */}
            <View style={styles.iconContainer}>
              <View style={styles.iconCircle}>
                <Icon name="checkmark" size={60} color="#FF8C42" />
              </View>
            </View>

            {/* Success Text */}
            <Text style={styles.successTitle}>Sukses!</Text>
            <Text style={styles.successSubtitle}>Akun anda sudah dibuat. Silahkan Login</Text>

            {/* Button */}
            <TouchableOpacity 
              style={styles.exploreButton}
              onPress={handleCloseSuccessModal}
            >
              <Text style={styles.exploreButtonText}>Mulai Explore</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default Register;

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
  welcomeContainer: {
    paddingHorizontal: 30,
    marginTop: 20,
    marginBottom: 40,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 10,
  },
  subtitleText: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  formContainer: {
    paddingHorizontal: 30,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: 10,
  },
  input: {
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  passwordContainer: {
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  passwordInput: {
    flex: 1,
    padding: 16,
    fontSize: 16,
    color: theme.colors.text,
  },
  eyeIcon: {
    padding: 5,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginTop: -15,
    marginBottom: 15,
    marginLeft: 5,
  },
  loader: {
    marginVertical: 20,
  },
  registerButton: {
    backgroundColor: theme.colors.text,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  registerButtonDisabled: {
    backgroundColor: theme.colors.border,
  },
  registerButtonText: {
    color: theme.colors.background,
    fontSize: 16,
    fontWeight: '600',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  loginText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  loginLink: {
    fontSize: 14,
    color: '#FF8C42',
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.modalOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    width: '90%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconContainer: {
    marginBottom: 30,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FF8C42',
  },
  successTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 10,
  },
  successSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: 40,
    textAlign: 'center',
  },
  exploreButton: {
    backgroundColor: theme.isDarkMode ? theme.colors.text : '#1a1a1a',
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 60,
    width: '100%',
    alignItems: 'center',
  },
  exploreButtonText: {
    color: theme.isDarkMode ? theme.colors.background : '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});