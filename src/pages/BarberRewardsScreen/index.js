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

const BarberRewardsScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('semua');
  const [rewards, setRewards] = useState([]);
  const [filteredRewards, setFilteredRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReward, setSelectedReward] = useState(null);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [redeemedVoucher, setRedeemedVoucher] = useState(null);

  useEffect(() => {
    loadUserData();
    loadRewards();
  }, []);

  useEffect(() => {
    filterRewards();
  }, [activeTab, rewards, searchQuery]);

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
    
    // Load semua rewards dan user's redeemed rewards
    const [rewardsResponse, redeemedResponse] = await Promise.all([
      axios.get(`${API_URL}/api/rewards/barber`),
      user ? axios.get(`${API_URL}/api/user-redeemed-rewards/${user.id}`) : Promise.resolve({ data: [] })
    ]);
    
    if (rewardsResponse.data) {
      // Tambahkan flag redeemed dan voucher_code dari data penukaran
      const rewardsWithStatus = rewardsResponse.data.map(reward => {
        const redeemedItem = redeemedResponse.data?.find(r => r.reward_id === reward.id);
        return {
          ...reward,
          redeemed: !!redeemedItem,
          voucher_code: redeemedItem?.voucher_code || null,
          redeemed_at: redeemedItem?.redeemed_at || null
        };
      });
      setRewards(rewardsWithStatus);
    }
  } catch (error) {
    console.log('Error loading rewards:', error.response);
  } finally {
    setLoading(false);
  }
};

  const filterRewards = () => {
    let filtered = rewards;

    // Filter by tab
    if (activeTab === 'riwayat') {
      // Filter untuk riwayat penukaran (sudah ditukar)
      filtered = filtered.filter(r => r.redeemed);
    } else {
      // Semua kupon yang tersedia
      filtered = filtered.filter(r => !r.redeemed);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(r => 
        r.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredRewards(filtered);
  };

  const handleRedeemPress = (reward) => {
    setSelectedReward(reward);
    // Jika di tab riwayat, langsung tampilkan voucher
    if (activeTab === 'riwayat') {
      // Set voucher dengan data reward yang sudah ada kode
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
      setLoading(true)

    } else {
      // Jika di tab semua, tampilkan modal konfirmasi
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

    setLoading(true)
    try {
      const response = await axios.post(`${API_URL}/api/redeem-reward`, {
        user_id: userData.id,
        reward_id: selectedReward.id,
        points: selectedReward.points
      });

      if (response.data.success) {
        // Update user points
        const updatedUserData = {
          ...userData,
          point_wallet: userData.point_wallet - selectedReward.points
        };
        await AsyncStorage.setItem('@dataSelf', JSON.stringify(updatedUserData));
        setUserData(updatedUserData);

        // Show voucher
        setRedeemedVoucher(response.data.voucher);
        setShowRedeemModal(false);
        setShowVoucherModal(true);
    setLoading(false)

        // Reload rewards
        loadRewards();
      }
    } catch (error) {
      console.log('Error redeeming reward:', error);
      Alert.alert('Error', 'Gagal menukar poin. Silakan coba lagi.');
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
        <Text style={styles.rewardPoints}>{item.points} poin</Text>
        {item.valid_until && (
          <Text style={styles.validText}>Valid s/d {item.valid_until}</Text>
        )}
        <TouchableOpacity 
          style={[
            styles.redeemButton,
            activeTab === 'riwayat' && styles.viewCodeButton
          ]}
          onPress={() => handleRedeemPress(item)}
        >
          <Text style={styles.redeemButtonText}>
            {activeTab === 'riwayat' ? 'Lihat Kode' : 'Tukar Point'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF8C42" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={20} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Barber Rewards</Text>
        <TouchableOpacity onPress={() => navigation.navigate('FilterScreen')}>
          <FontAwesome5 name="sliders-h" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <FontAwesome5 name="search" size={18} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari Kupon"
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'semua' && styles.activeTab]}
          onPress={() => setActiveTab('semua')}
        >
          <Text style={[styles.tabText, activeTab === 'semua' && styles.activeTabText]}>
            Semua Kupon
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'riwayat' && styles.activeTab]}
          onPress={() => setActiveTab('riwayat')}
        >
          <Text style={[styles.tabText, activeTab === 'riwayat' && styles.activeTabText]}>
            Riwayat
          </Text>
        </TouchableOpacity>
      </View>

      {/* Rewards Count */}
      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {filteredRewards.length} Kupon Tersedia
        </Text>
      </View>

      {/* Rewards List */}
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {filteredRewards.map((item, index) => (
          <RewardCard key={index} item={item} />
        ))}
        
        {filteredRewards.length === 0 && (
          <View style={styles.emptyState}>
            <FontAwesome5 name="gift" size={48} color="#CCC" />
            <Text style={styles.emptyText}>
              {activeTab === 'riwayat' ? 'Belum ada riwayat penukaran' : 'Tidak ada kupon tersedia'}
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Redeem Confirmation Modal */}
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
                <View style={styles.modalLocationRow}>
                  <FontAwesome5 name="map-marker-alt" size={16} color="#666" />
                  <Text style={styles.modalLocation}>Cleo Barber Coffee A</Text>
                </View>
                <View style={styles.modalPointRow}>
                  <FontAwesome5 name="coins" size={16} color="#FF8C42" />
                  <Text style={styles.modalPoints}>{selectedReward.points} Poin</Text>
                </View>
                
                <View style={styles.modalDivider} />
                
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <View style={styles.totalPointContainer}>
                    <FontAwesome5 name="coins" size={18} color="#FF8C42" />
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
                    <Text style={styles.sectionText}>1. Voucher ini berlaku hanya di Cleo Barber Coffee Cabang A</Text>
                    <Text style={styles.sectionText}>2. Voucher validity: from {redeemedVoucher.valid_from} to {redeemedVoucher.valid_until}</Text>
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
                        style={styles.qrImage}
                      />
                    ) : (
                      <Text style={styles.qrErrorText}>QR Code tidak tersedia</Text>
                    )}
                  </View>

                  <View style={styles.voucherCodeContainer}>
                    <Text style={styles.voucherCodeLabel}>Voucher Code: </Text>
                    <Text style={styles.voucherCode}>{redeemedVoucher.code}</Text>
                    <TouchableOpacity>
                      <FontAwesome5 name="copy" size={18} color="#666" />
                    </TouchableOpacity>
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

export default BarberRewardsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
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
    backgroundColor: '#FFF',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#000',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginRight: 20,
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: '#FF8C42',
  },
  tabText: {
    fontSize: 15,
    color: '#999',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#FF8C42',
    fontWeight: 'bold',
  },
  countContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  countText: {
    fontSize: 14,
    color: '#FF8C42',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  rewardCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  memberBadge: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    zIndex: 1,
  },
  memberBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '500',
  },
  rewardImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  bookmarkIcon: {
    position: 'absolute',
    top: 15,
    right: 15,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF8C42',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  rewardContent: {
    padding: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF5E6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 12,
  },
  categoryText: {
    fontSize: 12,
    color: '#FF8C42',
    fontWeight: '600',
  },
  rewardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  rewardPoints: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  validText: {
    fontSize: 13,
    color: '#FF6B6B',
    marginBottom: 16,
  },
  redeemButton: {
    backgroundColor: '#FF8C42',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  viewCodeButton: {
    backgroundColor: '#4CAF50',
  },
  redeemButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    marginTop: 16,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  redeemModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  modalLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalLocation: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  modalPointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalPoints: {
    fontSize: 14,
    color: '#FF8C42',
    marginLeft: 8,
    fontWeight: '600',
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#E5E5E5',
    marginVertical: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  totalPointContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalPoints: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF8C42',
    marginLeft: 8,
  },
  confirmButton: {
    backgroundColor: '#000',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Voucher Modal
  voucherModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  voucherModal: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    maxHeight: '90%',
  },
  voucherScrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  qrImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    backgroundColor: '#FFF',
  },
  qrErrorText: {
    color: '#666',
    fontSize: 14,
  },
  voucherHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  voucherImage: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    marginBottom: 20,
  },
  voucherTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 24,
  },
  voucherSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF8C42',
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
    marginBottom: 4,
  },
  qrContainer: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    marginBottom: 20,
  },
  voucherCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
  },
  voucherCodeLabel: {
    fontSize: 14,
    color: '#666',
  },
  voucherCode: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FF8C42',
    marginRight: 12,
  },
});