/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const PointMemberScreen = ({ navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState('explore');
  const [activeCategory, setActiveCategory] = useState('semua');
  const [barberRewards, setBarberRewards] = useState([]);
  const [cafeRewards, setCafeRewards] = useState([]);
  const [filteredRewards, setFilteredRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReward, setSelectedReward] = useState(null);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [redeemedVoucher, setRedeemedVoucher] = useState(null);

  const styles = createStyles(theme);

  useEffect(() => {
    loadUserData();
    loadRewards();
  }, []);

  useEffect(() => {
    filterRewards();
  }, [activeTab, activeCategory, barberRewards, cafeRewards, searchQuery]);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        setUserData(JSON.parse(data));
      }
    } catch (error) {
      console.log('Error loading user data:', error);
    }
  };

  const loadRewards = async () => {
    try {
      const userData = await AsyncStorage.getItem('@dataSelf');
      const user = userData ? JSON.parse(userData) : null;
      
      const [barberResponse, cafeResponse, barberRedeemedResponse, cafeRedeemedResponse] = await Promise.all([
        axios.get(`${API_URL}/api/rewards/barber`),
        axios.get(`${API_URL}/api/rewards/cafe`),
        user ? axios.get(`${API_URL}/api/user-redeemed-rewards/${user.id}`) : Promise.resolve({ data: [] }),
        user ? axios.get(`${API_URL}/api/user-redeemed-cafe-rewards/${user.id}`) : Promise.resolve({ data: [] })
      ]);
      
      if (barberResponse.data) {
        const barberWithStatus = barberResponse.data.map(reward => {
          const redeemedItem = barberRedeemedResponse.data?.find(r => r.reward_id === reward.id);
          return {
            ...reward,
            type: 'barber',
            redeemed: !!redeemedItem,
            voucher_code: redeemedItem?.voucher_code || null,
            redeemed_at: redeemedItem?.redeemed_at || null
          };
        });
        setBarberRewards(barberWithStatus);
      }

      if (cafeResponse.data) {
        const cafeWithStatus = cafeResponse.data.map(reward => {
          const redeemedItem = cafeRedeemedResponse.data?.find(r => r.reward_id === reward.id);
          return {
            ...reward,
            type: 'cafe',
            redeemed: !!redeemedItem,
            voucher_code: redeemedItem?.voucher_code || null,
            redeemed_at: redeemedItem?.redeemed_at || null
          };
        });
        setCafeRewards(cafeWithStatus);
      }
    } catch (error) {
      console.log('Error loading rewards:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterRewards = () => {
    let filtered = [];

    if (activeTab === 'explore') {
      const allRewards = [...barberRewards, ...cafeRewards];
      
      if (activeCategory === 'cafe') {
        filtered = allRewards.filter(r => r.type === 'cafe' && !r.redeemed);
      } else if (activeCategory === 'barber') {
        filtered = allRewards.filter(r => r.type === 'barber' && !r.redeemed);
      } else {
        filtered = allRewards.filter(r => !r.redeemed);
      }
    } else {
      filtered = [...barberRewards, ...cafeRewards].filter(r => r.redeemed);
    }

    if (searchQuery) {
      filtered = filtered.filter(r => 
        r.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredRewards(filtered);
  };

  const handleRedeemPress = (reward) => {
    setSelectedReward(reward);
    
    if (activeTab === 'kupon') {
      const voucherData = {
        ...reward,
        code: reward.voucher_code || reward.code || `VOUCHER-${reward.id}`,
        name: reward.name,
        image_url: reward.image_url,
        valid_from: reward.valid_from,
        valid_until: reward.valid_until
      };
      setRedeemedVoucher(voucherData);
      setShowVoucherModal(true);
    } else {
      setShowRedeemModal(true);
    }
  };

  const confirmRedeem = async () => {
    if (!userData || !selectedReward) return;

    if (userData.point_wallet < selectedReward.points) {
      Alert.alert('Poin Tidak Cukup', 'Poin Anda tidak mencukupi untuk menukar reward ini');
      setShowRedeemModal(false);
      return;
    }

    setLoading(true);
    try {
      const endpoint = selectedReward.type === 'barber' 
        ? `${API_URL}/api/redeem-reward`
        : `${API_URL}/api/redeem-cafe-reward`;

      const response = await axios.post(endpoint, {
        user_id: userData.id,
        reward_id: selectedReward.id,
        points: selectedReward.points
      });

      if (response.data.success) {
        const updatedUserData = {
          ...userData,
          point_wallet: userData.point_wallet - selectedReward.points
        };
        await AsyncStorage.setItem('@dataSelf', JSON.stringify(updatedUserData));
        setUserData(updatedUserData);

        setRedeemedVoucher(response.data.voucher);
        setShowRedeemModal(false);
        setShowVoucherModal(true);
        
        loadRewards();
      }
    } catch (error) {
      console.log('Error redeeming reward:', error);
      Alert.alert('Error', 'Gagal menukar poin. Silakan coba lagi.');
    } finally {
      setLoading(false);
      setShowRedeemModal(false);
    }
  };

  const RewardCard = ({ item }) => (
    <View style={styles.rewardCard}>
      <View style={styles.memberBadge}>
        <Text style={styles.memberBadgeText}>Member Only</Text>
      </View>
      <Image 
        source={{ uri: item.image_url || 'https://via.placeholder.com/300x200' }} 
        style={styles.rewardImage} 
      />
      <View style={styles.bookmarkIcon}>
        <FontAwesome5 name="bookmark" size={20} color="#FFF" />
      </View>
      <View style={styles.rewardContent}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
        <Text style={styles.rewardTitle}>{item.name}</Text>
        {item.valid_until && (
          <Text style={styles.validText}>Valid Until {item.valid_until}</Text>
        )}
        <TouchableOpacity 
          style={[
            styles.redeemButton,
            activeTab === 'kupon' && styles.viewCodeButton
          ]}
          onPress={() => handleRedeemPress(item)}
        >
          <Text style={styles.redeemButtonText}>
            {activeTab === 'kupon' ? 'Use Voucher' : 'Tukar Point'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Point Member</Text>
        <TouchableOpacity onPress={() => setShowQRModal(true)}>
          <FontAwesome5 name="info-circle" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Point Card */}
        <View style={styles.pointCard}>
          <Text style={styles.pointLabel}>Point Anda</Text>
          <View style={styles.pointRow}>
            <FontAwesome5 name="coins" size={24} color={theme.colors.primary} />
            <Text style={styles.pointValue}>{userData?.point_wallet || 0} Points</Text>
          </View>
          <View style={styles.updateInfo}>
            <Text style={styles.updateText}>
              Update Terakhir: {new Date().toLocaleDateString('id-ID', { 
                day: 'numeric', 
                month: 'long', 
                year: 'numeric' 
              })}
            </Text>
          </View>
          <Text style={styles.pointDescription}>
            Tukar poin anda dengan berbagai{'\n'}penawaran menarik kami
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <FontAwesome5 name="search" size={18} color={theme.colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari Kupon"
            placeholderTextColor={theme.colors.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity>
            <FontAwesome5 name="sliders-h" size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'explore' && styles.activeTab]}
            onPress={() => setActiveTab('explore')}
          >
            <Text style={[styles.tabText, activeTab === 'explore' && styles.activeTabText]}>
              Explore Kupon
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'kupon' && styles.activeTab]}
            onPress={() => setActiveTab('kupon')}
          >
            <Text style={[styles.tabText, activeTab === 'kupon' && styles.activeTabText]}>
              Kupon Saya ({[...barberRewards, ...cafeRewards].filter(r => r.redeemed).length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Category Pills */}
        {activeTab === 'explore' && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
            contentContainerStyle={styles.categoryContent}
          >
            <TouchableOpacity 
              style={[styles.categoryPill, activeCategory === 'semua' && styles.activeCategoryPill]}
              onPress={() => setActiveCategory('semua')}
            >
              <Text style={[styles.categoryPillText, activeCategory === 'semua' && styles.activeCategoryPillText]}>
                Semua
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.categoryPill, activeCategory === 'cafe' && styles.activeCategoryPill]}
              onPress={() => setActiveCategory('cafe')}
            >
              <Text style={[styles.categoryPillText, activeCategory === 'cafe' && styles.activeCategoryPillText]}>
                Cafe
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.categoryPill, activeCategory === 'barber' && styles.activeCategoryPill]}
              onPress={() => setActiveCategory('barber')}
            >
              <Text style={[styles.categoryPillText, activeCategory === 'barber' && styles.activeCategoryPillText]}>
                Barber
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* Rewards List */}
        <View style={styles.rewardsContainer}>
          {filteredRewards.map((item, index) => (
            <RewardCard key={index} item={item} />
          ))}
          
          {filteredRewards.length === 0 && (
            <View style={styles.emptyState}>
              <FontAwesome5 name="gift" size={48} color={theme.colors.border} />
              <Text style={styles.emptyText}>
                {activeTab === 'kupon' ? 'Belum ada kupon tersedia' : 'Tidak ada kupon tersedia'}
              </Text>
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* QR Member Modal */}
      <Modal
        visible={showQRModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowQRModal(false)}
      >
        <View style={styles.qrModalOverlay}>
          <View style={styles.qrModalContent}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setShowQRModal(false)}
            >
              <FontAwesome5 name="times" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            
            <Text style={styles.qrModalTitle}>QR Member</Text>
            
            <View style={styles.qrCard}>
              {userData?.qr_code ? (
                <Image
                  source={{
                    uri: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                      userData.qr_code
                    )}`,
                  }}
                  style={styles.qrImage}
                />
              ) : (
                <View style={styles.noQrContainer}>
                  <FontAwesome5 name="qrcode" size={100} color={theme.colors.border} />
                  <Text style={styles.noQrText}>QR Code tidak tersedia</Text>
                </View>
              )}
            </View>

            <Text style={styles.qrDescription}>
              Berikan QR ini kepada Kasir saat Transaksi untuk mendapatkan Point
            </Text>
          </View>
        </View>
      </Modal>

      {/* Redeem Modal */}
      <Modal
        visible={showRedeemModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRedeemModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.redeemModal}>
            {selectedReward && (
              <>
                <Image 
                  source={{ uri: selectedReward.image_url }} 
                  style={styles.modalImage}
                />
                <Text style={styles.modalTitle}>{selectedReward.name}</Text>
                <View style={styles.modalPointRow}>
                  <FontAwesome5 name="coins" size={16} color={theme.colors.primary} />
                  <Text style={styles.modalPoints}>{selectedReward.points} Poin</Text>
                </View>
                
                <View style={styles.modalDivider} />
                
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <View style={styles.totalPointContainer}>
                    <FontAwesome5 name="coins" size={18} color={theme.colors.primary} />
                    <Text style={styles.totalPoints}>{selectedReward.points}</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  style={styles.confirmButton}
                  onPress={confirmRedeem}
                >
                  <Text style={styles.confirmButtonText}>Tukar Point</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Voucher Modal */}
      <Modal
        visible={showVoucherModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowVoucherModal(false)}
      >
        <View style={styles.voucherModalOverlay}>
          <View style={styles.voucherModal}>
            <View style={styles.voucherHandle} />
            
            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.voucherScrollContent}
            >
              {redeemedVoucher && (
                <>
                  <Image 
                    source={{ uri: redeemedVoucher.image_url }} 
                    style={styles.voucherImage}
                  />
                  
                  <Text style={styles.voucherTitle}>Kupon Gratis {redeemedVoucher.name}</Text>
                  
                  <View style={styles.voucherSection}>
                    <Text style={styles.sectionTitle}>Syarat dan Ketentuan</Text>
                    <Text style={styles.sectionText}>1. Voucher ini berlaku di Cleo Barber Coffee</Text>
                    <Text style={styles.sectionText}>2. Valid: {redeemedVoucher.valid_from} - {redeemedVoucher.valid_until}</Text>
                    <Text style={styles.sectionText}>3. Hanya bisa digunakan 1x</Text>
                  </View>

                  <View style={styles.voucherSection}>
                    <Text style={styles.sectionTitle}>Cara Menggunakan:</Text>
                    <Text style={styles.sectionText}>Perlihatkan QR ini kepada Kasir</Text>
                  </View>

                  <View style={styles.qrContainer}>
                    {redeemedVoucher?.code ? (
                      <Image
                        source={{
                          uri: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                            redeemedVoucher.code
                          )}`,
                        }}
                        style={styles.voucherQRImage}
                      />
                    ) : (
                      <Text style={styles.qrErrorText}>QR Code tidak tersedia</Text>
                    )}
                  </View>

                  <View style={styles.voucherCodeContainer}>
                    <Text style={styles.voucherCodeLabel}>Voucher Code: </Text>
                    <Text style={styles.voucherCode}>{redeemedVoucher.code}</Text>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default PointMemberScreen;

const createStyles = (theme) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: theme.colors.background
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingVertical: 16, 
    backgroundColor: theme.colors.surface 
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: theme.colors.text 
  },
  pointCard: { 
    backgroundColor: theme.isDarkMode ? theme.colors.card : '#1a1a1a',
    marginHorizontal: 20, 
    marginTop: 20, 
    borderRadius: 20, 
    padding: 24, 
    alignItems: 'center' 
  },
  pointLabel: { 
    fontSize: 14, 
    color: '#FFF', 
    marginBottom: 8 
  },
  pointRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  pointValue: { 
    fontSize: 32, 
    fontWeight: 'bold', 
    color: theme.colors.primary, 
    marginLeft: 12 
  },
  updateInfo: { 
    backgroundColor: 'rgba(255, 255, 255, 0.1)', 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 20, 
    marginBottom: 16 
  },
  updateText: { 
    fontSize: 12, 
    color: '#CCC' 
  },
  pointDescription: { 
    fontSize: 13, 
    color: '#CCC', 
    textAlign: 'center', 
    lineHeight: 20 
  },
  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: theme.colors.card, 
    marginHorizontal: 20, 
    marginTop: 20, 
    borderRadius: 12, 
    paddingHorizontal: 16, 
    height: 48, 
    gap: 12,
    borderWidth: theme.isDarkMode ? 1 : 0,
    borderColor: theme.colors.border
  },
  searchInput: { 
    flex: 1, 
    fontSize: 15, 
    color: theme.colors.text 
  },
  tabContainer: { 
    flexDirection: 'row', 
    marginHorizontal: 20, 
    marginTop: 20, 
    borderBottomWidth: 1, 
    borderBottomColor: theme.colors.border
  },
  tab: { 
    paddingVertical: 12, 
    paddingHorizontal: 20, 
    marginRight: 20 
  },
  activeTab: { 
    borderBottomWidth: 3, 
    borderBottomColor: theme.colors.primary 
  },
  tabText: { 
    fontSize: 15, 
    color: theme.colors.textTertiary, 
    fontWeight: '500' 
  },
  activeTabText: { 
    color: theme.colors.primary, 
    fontWeight: 'bold' 
  },
  categoryScroll: { 
    marginTop: 16 
  },
  categoryContent: { 
    paddingHorizontal: 20, 
    gap: 12 
  },
  categoryPill: { 
    paddingHorizontal: 24, 
    paddingVertical: 10, 
    borderRadius: 20, 
    borderWidth: 1, 
    borderColor: theme.colors.primary, 
    backgroundColor: theme.colors.card 
  },
  activeCategoryPill: { 
    backgroundColor: theme.colors.primary 
  },
  categoryPillText: { 
    fontSize: 14, 
    color: theme.colors.primary, 
    fontWeight: '500' 
  },
  activeCategoryPillText: { 
    color: '#FFF' 
  },
  rewardsContainer: { 
    paddingHorizontal: 20, 
    marginTop: 20 
  },
  rewardCard: { 
    backgroundColor: theme.colors.card, 
    borderRadius: 16, 
    marginBottom: 16, 
    overflow: 'hidden', 
    shadowColor: theme.colors.shadowColor, 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 8, 
    elevation: 3,
    borderWidth: theme.isDarkMode ? 1 : 0,
    borderColor: theme.colors.border
  },
  memberBadge: { 
    position: 'absolute', 
    top: 15, 
    left: 15, 
    backgroundColor: 'rgba(0, 0, 0, 0.6)', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 20, 
    zIndex: 1 
  },
  memberBadgeText: { 
    color: '#FFF', 
    fontSize: 12, 
    fontWeight: '500' 
  },
  rewardImage: { 
    width: '100%', 
    height: 180, 
    resizeMode: 'cover' 
  },
  bookmarkIcon: { 
    position: 'absolute', 
    top: 15, 
    right: 15, 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: theme.colors.primary, 
    justifyContent: 'center', 
    alignItems: 'center', 
    zIndex: 1 
  },
  rewardContent: { 
    padding: 16 
  },
  categoryBadge: { 
    alignSelf: 'flex-start', 
    backgroundColor: theme.colors.primaryLight, 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 16, 
    marginBottom: 12 
  },
  categoryText: { 
    fontSize: 12, 
    color: theme.colors.primary, 
    fontWeight: '600' 
  },
  rewardTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: theme.colors.text, 
    marginBottom: 8 
  },
  validText: { 
    fontSize: 13, 
    color: theme.colors.textSecondary, 
    marginBottom: 16 
  },
  redeemButton: { 
    backgroundColor: theme.colors.primary, 
    borderRadius: 12, 
    paddingVertical: 12, 
    alignItems: 'center' 
  },
  viewCodeButton: { 
    backgroundColor: '#4CAF50' 
  },
  redeemButtonText: { 
    color: '#FFF', 
    fontSize: 15, 
    fontWeight: 'bold' 
  },
  emptyState: { 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: 60 
  },
  emptyText: { 
    fontSize: 14, 
    color: theme.colors.textTertiary, 
    marginTop: 16 
  },
  qrModalOverlay: { 
    flex: 1, 
    backgroundColor: theme.colors.modalOverlay, 
    justifyContent: 'center', 
    padding: 20 
  },
  qrModalContent: { 
    backgroundColor: theme.colors.card, 
    borderRadius: 24, 
    padding: 24 
  },
  closeButton: { 
    alignSelf: 'flex-end', 
    marginBottom: 16 
  },
  qrModalTitle: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: theme.colors.text, 
    textAlign: 'center', 
    marginBottom: 24 
  },
  qrCard: { 
    backgroundColor: theme.colors.input, 
    borderRadius: 20, 
    padding: 32, 
    alignItems: 'center', 
    marginBottom: 24 
  },
  qrImage: { 
    width: 250, 
    height: 250 
  },
  noQrContainer: { 
    width: 250, 
    height: 250, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  noQrText: { 
    fontSize: 14, 
    color: theme.colors.textTertiary, 
    marginTop: 16 
  },
  qrDescription: { 
    fontSize: 16, 
    color: theme.colors.textSecondary, 
    textAlign: 'center', 
    lineHeight: 24 
  },
  modalOverlay: { 
    flex: 1, 
    backgroundColor: theme.colors.modalOverlay, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 20 
  },
  redeemModal: { 
    backgroundColor: theme.colors.card, 
    borderRadius: 20, 
    padding: 24, 
    width: '100%', 
    maxWidth: 400 
  },
  modalImage: { 
    width: '100%', 
    height: 150, 
    borderRadius: 12, 
    marginBottom: 16 
  },
  modalTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: theme.colors.text, 
    marginBottom: 12 
  },
  modalPointRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  modalPoints: { 
    fontSize: 14, 
    color: theme.colors.primary, 
    marginLeft: 8, 
    fontWeight: '600' 
  },
  modalDivider: { 
    height: 1, 
    backgroundColor: theme.colors.border, 
    marginVertical: 16 
  },
  totalRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  totalLabel: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: theme.colors.text 
  },
  totalPointContainer: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  totalPoints: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: theme.colors.primary, 
    marginLeft: 8 
  },
  confirmButton: { 
    backgroundColor: theme.colors.text, 
    borderRadius: 12, 
    paddingVertical: 16, 
    alignItems: 'center' 
  },
  confirmButtonText: { 
    color: theme.colors.background, 
    fontSize: 16, 
    fontWeight: 'bold' 
  },
  voucherModalOverlay: { 
    flex: 1, 
    backgroundColor: theme.colors.modalOverlay, 
    justifyContent: 'flex-end' 
  },
  voucherModal: { 
    backgroundColor: theme.colors.card, 
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24, 
    paddingTop: 24, 
    maxHeight: '90%' 
  },
  voucherScrollContent: { 
    paddingHorizontal: 24, 
    paddingBottom: 24 
  },
  voucherHandle: { 
    width: 40, 
    height: 4, 
    backgroundColor: theme.colors.border, 
    borderRadius: 2, 
    alignSelf: 'center', 
    marginBottom: 20 
  },
  voucherImage: { 
    width: '100%', 
    height: 180, 
    borderRadius: 16, 
    marginBottom: 20 
  },
  voucherTitle: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: theme.colors.text, 
    marginBottom: 24 
  },
  voucherSection: { 
    marginBottom: 20 
  },
  sectionTitle: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: theme.colors.primary, 
    marginBottom: 12 
  },
  sectionText: { 
    fontSize: 14, 
    color: theme.colors.textSecondary, 
    lineHeight: 22, 
    marginBottom: 4 
  },
  qrContainer: { 
    alignItems: 'center', 
    paddingVertical: 24, 
    backgroundColor: theme.colors.input, 
    borderRadius: 16, 
    marginBottom: 20 
  },
  voucherQRImage: { 
    width: 200, 
    height: 200, 
    borderRadius: 12 
  },
  qrErrorText: { 
    color: theme.colors.textSecondary, 
    fontSize: 14 
  },
  voucherCodeContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: theme.colors.input, 
    padding: 16, 
    borderRadius: 12 
  },
  voucherCodeLabel: { 
    fontSize: 14, 
    color: theme.colors.textSecondary 
  },
  voucherCode: { 
    fontSize: 14, 
    fontWeight: 'bold', 
    color: theme.colors.primary, 
    marginLeft: 4 
  },
});