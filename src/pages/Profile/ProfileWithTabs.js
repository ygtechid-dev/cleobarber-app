/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  Linking,
} from 'react-native';

import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';

const ProfileWithTabs = ({ navigation }) => {
  const { theme, toggleTheme, isDarkMode } = useTheme();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aboutModal, setAboutModal] = useState(false);
  const [termsModal, setTermsModal] = useState(false);

  // Define styles here, after theme is available
  const styles = createStyles(theme);

  useFocusEffect(
    React.useCallback(() => {
      loadUserData();
    }, [])
  );

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        setUserData(JSON.parse(data));
      }
    } catch (error) {
      console.log('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMembershipLevel = (level) => {
    switch(level) {
      case 'Silver': return { current: 0, total: 2 };
      case 'Gold': return { current: 1, total: 2 };
      case 'Platinum': return { current: 2, total: 2 };
      default: return { current: 0, total: 2 };
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Apakah Anda yakin ingin keluar?',
      [
        {
          text: 'Batal',
          style: 'cancel'
        },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.log('Error logging out:', error);
            }
          },
          style: 'destructive'
        }
      ]
    );
  };

  const handleWebsite = () => {
    Linking.openURL('https://cleobarbercoffee.id');
  };

  const handleTheme = () => {
    toggleTheme();
    Alert.alert(
      'Tema Diubah', 
      `Tema berhasil diubah ke ${!isDarkMode ? 'Dark Mode' : 'Light Mode'}`
    );
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const membershipLevel = getMembershipLevel(userData?.membership_level || 'Silver');

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profil</Text>
        <TouchableOpacity 
          onPress={() => navigation.navigate('EditProfile')}
          style={styles.headerIconButton}
        >
          <FontAwesome5 name="edit" size={20} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <Image
            source={{ uri: userData?.img_profile || 'https://via.placeholder.com/100' }}
            style={styles.profileImage}
          />
          <Text style={styles.profileName}>{userData?.name || 'User'}</Text>
          <View style={styles.membershipBadge}>
            <FontAwesome5 name="star" size={14} color={theme.colors.primary} />
            <Text style={styles.membershipText}>{userData?.membership_level || 'Silver'}</Text>
          </View>
          
          <View style={styles.pointsContainer}>
            <FontAwesome5 name="coins" size={20} color={theme.colors.primary} />
            <Text style={styles.pointsValue}>{userData?.point_wallet || 0}</Text>
            <Text style={styles.pointsLabel}>Poin</Text>
          </View>

          {/* Simplified Progress */}
          <View style={styles.progressContainer}>
            <View style={styles.levelIndicators}>
              {['Silver', 'Gold', 'Platinum'].map((level, index) => (
                <View 
                  key={level} 
                  style={[
                    styles.levelDot,
                    index <= membershipLevel.current && styles.levelDotActive
                  ]} 
                />
              ))}
            </View>
          </View>
        </View>

        {/* Menu Cards */}
        <View style={styles.menuSection}>
          <TouchableOpacity 
            style={styles.menuCard}
            onPress={() => setAboutModal(true)}
          >
            <View style={styles.menuIcon}>
              <FontAwesome5 name="info-circle" size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.menuText}>Tentang Kami</Text>
            <FontAwesome5 name="chevron-right" size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuCard}
            onPress={() => setTermsModal(true)}
          >
            <View style={styles.menuIcon}>
              <FontAwesome5 name="file-alt" size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.menuText}>Syarat & Ketentuan</Text>
            <FontAwesome5 name="chevron-right" size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuCard}
            onPress={handleWebsite}
          >
            <View style={styles.menuIcon}>
              <FontAwesome5 name="globe" size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.menuText}>Website</Text>
            <FontAwesome5 name="chevron-right" size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuCard}
            onPress={handleTheme}
          >
            <View style={styles.menuIcon}>
              <FontAwesome5 
                name={isDarkMode ? "sun" : "moon"} 
                size={20} 
                color={theme.colors.primary} 
              />
            </View>
            <Text style={styles.menuText}>
              {isDarkMode ? 'Light Mode' : 'Dark Mode'}
            </Text>
            <FontAwesome5 name="chevron-right" size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.menuCard, styles.logoutCard]}
            onPress={handleLogout}
          >
            <View style={styles.menuIcon}>
              <FontAwesome5 name="sign-out-alt" size={20} color={theme.colors.error} />
            </View>
            <Text style={[styles.menuText, styles.logoutText]}>Logout</Text>
            <FontAwesome5 name="chevron-right" size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* About Modal */}
      <Modal
        visible={aboutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setAboutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tentang Kami</Text>
              <TouchableOpacity onPress={() => setAboutModal(false)}>
                <FontAwesome5 name="times" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalText}>
                <Text style={styles.boldText}>Cleo Barber & Coffee</Text> adalah destinasi premium yang menggabungkan layanan barbershop profesional dengan kenyamanan coffee shop berkualitas.
              </Text>
              <Text style={styles.modalText}>
                Kami berkomitmen memberikan pengalaman terbaik bagi setiap pelanggan dengan layanan grooming berkelas dan kopi pilihan yang disajikan dengan penuh passion.
              </Text>
              <Text style={styles.modalText}>
                Dengan tim barber berpengalaman dan barista profesional, kami menciptakan ruang di mana Anda dapat merawat penampilan sambil menikmati secangkir kopi favorit.
              </Text>
              <Text style={styles.modalSubtitle}>Visi Kami</Text>
              <Text style={styles.modalText}>
                Menjadi barbershop dan coffee shop pilihan utama yang menghadirkan pengalaman premium dan memorable bagi setiap pengunjung.
              </Text>
              <Text style={styles.modalSubtitle}>Misi Kami</Text>
              <Text style={styles.modalText}>
                • Memberikan layanan grooming berkualitas tinggi{'\n'}
                • Menyajikan kopi dan minuman terbaik{'\n'}
                • Menciptakan atmosfer yang nyaman dan profesional{'\n'}
                • Membangun komunitas pecinta grooming dan kopi
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Terms Modal */}
      <Modal
        visible={termsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setTermsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Syarat & Ketentuan</Text>
              <TouchableOpacity onPress={() => setTermsModal(false)}>
                <FontAwesome5 name="times" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalSubtitle}>1. Ketentuan Umum</Text>
              <Text style={styles.modalText}>
                Dengan menggunakan aplikasi ini, Anda menyetujui semua syarat dan ketentuan yang berlaku. Kami berhak mengubah syarat dan ketentuan tanpa pemberitahuan sebelumnya.
              </Text>

              <Text style={styles.modalSubtitle}>2. Keanggotaan & Poin</Text>
              <Text style={styles.modalText}>
                • Poin berlaku selama 1 tahun sejak diperoleh{'\n'}
                • Poin tidak dapat diuangkan atau dipindahtangankan{'\n'}
                • Tier keanggotaan (Silver, Gold, Platinum) ditentukan berdasarkan akumulasi transaksi{'\n'}
                • Keanggotaan dapat berubah sesuai aktivitas transaksi
              </Text>

              <Text style={styles.modalSubtitle}>3. Reservasi & Pembatalan</Text>
              <Text style={styles.modalText}>
                • Reservasi dapat dibatalkan maksimal 2 jam sebelum jadwal{'\n'}
                • Pembatalan di luar ketentuan akan dikenakan penalti{'\n'}
                • No-show tanpa konfirmasi dapat mempengaruhi status keanggotaan
              </Text>

              <Text style={styles.modalSubtitle}>4. Penukaran Reward</Text>
              <Text style={styles.modalText}>
                • Reward yang telah ditukar tidak dapat dikembalikan{'\n'}
                • Reward berlaku sesuai periode yang ditentukan{'\n'}
                • Beberapa reward memiliki syarat dan ketentuan khusus
              </Text>

              <Text style={styles.modalSubtitle}>5. Privasi & Keamanan</Text>
              <Text style={styles.modalText}>
                • Data pribadi Anda dilindungi sesuai kebijakan privasi kami{'\n'}
                • Anda bertanggung jawab atas keamanan akun Anda{'\n'}
                • Segera laporkan jika terjadi aktivitas mencurigakan
              </Text>

              <Text style={styles.modalSubtitle}>6. Layanan</Text>
              <Text style={styles.modalText}>
                • Kami berhak menolak layanan jika diperlukan{'\n'}
                • Harga dan layanan dapat berubah sewaktu-waktu{'\n'}
                • Promosi dan penawaran khusus memiliki syarat tersendiri
              </Text>

              <Text style={styles.modalText}>
                Untuk informasi lebih lanjut, silakan hubungi customer service kami atau kunjungi website resmi kami.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ProfileWithTabs;

// Move createStyles function outside component
const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: theme.colors.surface,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  headerIconButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  profileCard: {
    backgroundColor: theme.colors.card,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: theme.isDarkMode ? 0.3 : 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: theme.colors.primary,
    marginBottom: 16,
  },
  profileName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  membershipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  membershipText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '600',
    marginLeft: 6,
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  pointsValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginHorizontal: 8,
  },
  pointsLabel: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  progressContainer: {
    marginTop: 20,
    width: '100%',
  },
  levelIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  levelDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.border,
  },
  levelDotActive: {
    backgroundColor: theme.colors.primary,
  },
  menuSection: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: theme.isDarkMode ? 0.2 : 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '500',
  },
  logoutCard: {
    marginTop: 8,
  },
  logoutText: {
    color: theme.colors.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.modalOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  modalBody: {
    padding: 20,
  },
  modalSubtitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  modalText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 22,
    marginBottom: 12,
  },
  boldText: {
    fontWeight: 'bold',
    color: theme.colors.text,
  },
});