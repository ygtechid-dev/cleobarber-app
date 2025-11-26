/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';
import Profile from '../../pages/Profile/ProfileWithTabs';
import QRMemberScreen from '../../pages/QRMemberScreen';
import PointMemberScreen from '../../pages/PointMemberScreen';
import NotificationScreen from '../../pages/NotificationScreen';

const { width: screenWidth } = Dimensions.get('window');

// Home Screen Component
const HomeScreen = ({ navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allBanners, setAllBanners] = useState([]);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [nearbyOutlets, setNearbyOutlets] = useState([]);
  const [priceList, setPriceList] = useState([]);
  const [loadingOutlets, setLoadingOutlets] = useState(false);
  const flatListRef = useRef(null);

  const styles = createStyles(theme);

  useFocusEffect(
    React.useCallback(() => {
      loadUserData();
      loadBanners();
      loadNearbyOutlets();
      loadPriceList();
    }, [])
  );

  // Auto slide banner
  useEffect(() => {
    if (allBanners.length > 0) {
      const interval = setInterval(() => {
        setCurrentBannerIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % allBanners.length;
          flatListRef.current?.scrollToIndex({
            index: nextIndex,
            animated: true,
          });
          return nextIndex;
        });
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [allBanners.length]);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        const parsedData = JSON.parse(data);
        setUserData(parsedData);
      }
    } catch (error) {
      console.log('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBanners = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/banners`);
      if (response.data) {
        setAllBanners(response.data.data);
      }
    } catch (error) {
      console.log('Error loading banners:', error);
    }
  };

  const loadNearbyOutlets = async () => {
    try {
      setLoadingOutlets(true);
      const response = await axios.get(
        `${API_URL}/api/outlets/nearby?latitude=-6.2088&longitude=106.8456&radius=50&limit=5`
      );
      if (response.data && response.data.success) {
        setNearbyOutlets(response.data.data || []);
      }
    } catch (error) {
      console.log('Error loading nearby outlets:', error);
      try {
        const response = await axios.get(`${API_URL}/api/outlets?is_active=true`);
        if (response.data && response.data.success) {
          setNearbyOutlets(response.data.data.slice(0, 5) || []);
        }
      } catch (fallbackError) {
        console.log('Error loading outlets fallback:', fallbackError);
      }
    } finally {
      setLoadingOutlets(false);
    }
  };

  const loadPriceList = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/pricelist-barber?is_active=true`);
      if (response.data && response.data.success) {
        setPriceList(response.data.data || []);
      }
    } catch (error) {
      console.log('Error loading pricelist:', error);
      setPriceList([
        { id: 1, service_name: 'Haircut Regular', price: 50000, category: 'Haircut' },
        { id: 2, service_name: 'Haircut Premium', price: 75000, category: 'Haircut' },
        { id: 3, service_name: 'Hair Wash', price: 15000, category: 'Treatment' },
        { id: 4, service_name: 'Hair Color', price: 150000, category: 'Coloring' },
        { id: 5, service_name: 'Styling', price: 35000, category: 'Styling' },
        { id: 6, service_name: 'Shaving', price: 25000, category: 'Grooming' },
      ]);
    }
  };

  const formatCurrency = (amount) => {
    return `Rp ${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleBannerPress = (banner) => {
    setSelectedBanner(banner);
    setShowDetailModal(true);
  };

  const categories = [
    { id: 1, title: 'Voucher', icon: 'ticket-alt', screen: 'PointMemberScreen' },
    { id: 2, title: 'Outlet', icon: 'store', screen: 'OutletListScreen' },
    { id: 3, title: 'Log Style', icon: 'history', screen: 'LogStyleScreen' },
    { id: 4, title: 'Keluhan', icon: 'exclamation-circle', screen: 'ComplaintScreen' },
  ];

  const renderBannerItem = ({ item }) => (
    <TouchableOpacity style={styles.bannerSlide} onPress={() => handleBannerPress(item)}>
      <Image source={{ uri: item.image_url }} style={styles.bannerImage} />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar 
        backgroundColor={theme.colors.surface} 
        barStyle={isDarkMode ? "light-content" : "dark-content"} 
      />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <Image
              source={{ uri: userData?.img_profile || 'https://via.placeholder.com/60' }}
              style={styles.avatar}
            />
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{userData?.name || 'User'}</Text>
              <Text style={styles.membershipLevel}>{userData?.membership_level || 'Silver'}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => navigation.navigate('NotificationScreen')}
          >
            <FontAwesome5 name="bell" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Points Card / Member Registration Card */}
        {userData?.membership_level === 'Non-Member' ? (
          <View style={styles.membershipCard}>
            <View style={styles.membershipHeader}>
              <View style={styles.membershipIconBox}>
                <FontAwesome5 name="crown" size={24} color={theme.colors.primary} />
              </View>
              <View style={styles.membershipHeaderText}>
                <Text style={styles.membershipTitle}>Belum Jadi Member</Text>
                <Text style={styles.membershipSubtitle}>Cleo Barber Coffee</Text>
              </View>
            </View>

            <View style={styles.membershipDivider} />

            <Text style={styles.membershipDesc}>
              Transaksi minimal Rp 150.000 atau daftar member langsung untuk dapatkan poin & promo
              eksklusif
            </Text>

            <TouchableOpacity
              style={styles.daftarMemberButton}
              onPress={() => navigation.navigate('MemberRegistrationScreen')}
            >
              <Text style={styles.daftarMemberText}>Daftar Member Sekarang</Text>
              <FontAwesome5 name="chevron-right" size={14} color="#FFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.pointsCard}>
            <View style={styles.pointsLeft}>
              <FontAwesome5 name="coins" size={24} color={theme.colors.primary} />
              <View style={styles.pointsInfo}>
                <Text style={styles.pointsAmount}>{userData?.point_wallet || 0} Points</Text>
                <Text style={styles.pointsLabel}>Tukar Point Sekarang</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.tukarButton}
              onPress={() => navigation.navigate('PointMemberScreen')}
            >
              <Text style={styles.tukarButtonText}>Tukar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Auto Slide Banner Section */}
        <View style={styles.bannerSection}>
          {allBanners.length > 0 ? (
            <>
              <FlatList
                ref={flatListRef}
                data={allBanners}
                renderItem={renderBannerItem}
                keyExtractor={(item) => item.id.toString()}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(event.nativeEvent.contentOffset.x / (screenWidth - 40));
                  setCurrentBannerIndex(index);
                }}
              />

              {/* Indicator Dots */}
              <View style={styles.indicatorContainer}>
                {allBanners.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.indicator,
                      currentBannerIndex === index && styles.activeIndicator,
                    ]}
                  />
                ))}
              </View>
            </>
          ) : (
            <View style={styles.bannerSlide}>
              <Image source={require('../../assets/promo-barber.png')} style={styles.bannerImage} />
            </View>
          )}
        </View>

        {/* Kategori Section */}
        <View style={styles.categorySection}>
          <View style={styles.categoryGrid}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryItem}
                onPress={() => navigation.navigate(category.screen)}
              >
                <View style={styles.categoryIconBox}>
                  <FontAwesome5 name={category.icon} size={24} color={theme.colors.primary} />
                </View>
                <Text style={styles.categoryText}>{category.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Outlet Terdekat Section */}
        <View style={styles.outletSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Outlet Terdekat</Text>
            <TouchableOpacity onPress={() => navigation.navigate('OutletListScreen')}>
              <Text style={styles.lihatSemua}>Lihat Semua →</Text>
            </TouchableOpacity>
          </View>

          {loadingOutlets ? (
            <View style={{ paddingHorizontal: 20, paddingVertical: 20 }}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
            </View>
          ) : nearbyOutlets.length === 0 ? (
            <View style={{ paddingHorizontal: 20, paddingVertical: 20 }}>
              <Text style={{ textAlign: 'center', color: theme.colors.textTertiary }}>
                Tidak ada outlet terdekat
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.outletScrollContent}
            >
              {nearbyOutlets.map((outlet) => (
                <TouchableOpacity
                  key={outlet.id}
                  style={styles.outletCard}
                  onPress={() => navigation.navigate('OutletDetailScreen', { outlet })}
                >
                  <Image
                    source={{
                      uri:
                        outlet.photo_url ||
                        'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=600',
                    }}
                    style={styles.outletImage}
                  />
                  <View style={styles.outletOverlay}>
                    <View style={styles.outletBadge}>
                      <Text style={styles.outletBadgeText}>Buka</Text>
                    </View>
                  </View>
                  <View style={styles.outletInfo}>
                    <Text style={styles.outletName} numberOfLines={1}>
                      {outlet.name}
                    </Text>
                    <View style={styles.outletTimeRow}>
                      <FontAwesome5 name="clock" size={12} color={theme.colors.textSecondary} />
                      <Text style={styles.outletTime}>{outlet.open_hours || '09:00 - 22:00'}</Text>
                    </View>
                    {outlet.distance_km && (
                      <Text style={styles.outletDistance}>{outlet.distance_km} KM</Text>
                    )}
                    <Text style={styles.outletAddress} numberOfLines={2}>
                      {outlet.address}
                    </Text>
                    <View style={styles.outletActions}>
                      <TouchableOpacity style={styles.lihatOutletButton}>
                        <Text style={styles.lihatOutletText}>Lihat Outlet</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.mapButton}>
                        <FontAwesome5 name="location-arrow" size={16} color="#FFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Pricelist Section */}
        <View style={styles.pricelistSection}>
          <Text style={styles.sectionTitle}>Pricelist</Text>
          {priceList.length === 0 ? (
            <View style={{ paddingVertical: 20 }}>
              <Text style={{ textAlign: 'center', color: theme.colors.textTertiary }}>
                Tidak ada pricelist
              </Text>
            </View>
          ) : (
            <View style={styles.pricelistList}>
              {priceList.map((item, index) => (
                <View key={item.id || index} style={styles.pricelistCard}>
                  <View style={styles.pricelistImageContainer}>
                    <Image
                      source={{ uri: item.image_url || 'https://via.placeholder.com/80' }}
                      style={styles.pricelistImage}
                    />
                  </View>
                  <View style={styles.pricelistContent}>
                    <Text style={styles.pricelistName}>{item.service_name}</Text>
                    <Text style={styles.pricelistPrice}>{formatCurrency(item.price)}</Text>
                    {item.outlet_names && item.outlet_names.length > 0 && (
                      <View style={styles.outletAvailability}>
                        <Text style={styles.availabilityLabel}>Tersedia di outlet:</Text>
                        <View style={styles.outletTags}>
                          {item.outlet_names.slice(0, 2).map((outletName, idx) => (
                            <View key={idx} style={styles.outletTag}>
                              <Text style={styles.outletTagText}>{outletName}</Text>
                            </View>
                          ))}
                          {item.outlet_names.length > 2 && (
                            <View style={styles.outletTag}>
                              <Text style={styles.outletTagText}>
                                +{item.outlet_names.length - 2} lainnya
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Detail Modal */}
      <Modal
        visible={showDetailModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />

            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedBanner && (
                <>
                  <Image source={{ uri: selectedBanner.image_url }} style={styles.modalImage} />

                  <View style={styles.modalBody}>
                    <Text style={styles.modalTitle}>{selectedBanner.title}</Text>

                    <View style={styles.modalSection}>
                      <View style={styles.iconRow}>
                        <FontAwesome5 name="calendar" size={16} color={theme.colors.primary} />
                        <Text style={styles.iconRowText}>Periode Promo</Text>
                      </View>
                      <Text style={styles.sectionText}>
                        {formatDate(selectedBanner.start_date)} -{' '}
                        {formatDate(selectedBanner.end_date)}
                      </Text>
                    </View>

                    <View style={styles.modalSection}>
                      <View style={styles.iconRow}>
                        <FontAwesome5 name="tag" size={16} color={theme.colors.primary} />
                        <Text style={styles.iconRowText}>Kategori</Text>
                      </View>
                      <Text style={styles.sectionText}>
                        {selectedBanner.type === 'barber' ? 'Barber' : 'Cafe'}
                      </Text>
                    </View>

                    <View style={styles.modalSection}>
                      <View style={styles.iconRow}>
                        <FontAwesome5 name="info-circle" size={16} color={theme.colors.primary} />
                        <Text style={styles.iconRowText}>Syarat & Ketentuan</Text>
                      </View>
                      <Text style={styles.sectionText}>
                        1. Promo berlaku sesuai periode yang ditentukan{'\n'}
                        2. Tidak dapat digabungkan dengan promo lain{'\n'}
                        3. Berlaku untuk semua member Cleo Barber Coffee{'\n'}
                        4. Syarat dan ketentuan dapat berubah sewaktu-waktu
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.closeButton}
                      onPress={() => setShowDetailModal(false)}
                    >
                      <Text style={styles.closeButtonText}>Tutup</Text>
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

// Bottom Tab Navigator
const Tab = createBottomTabNavigator();

const HomeWithTabs = () => {
  const { theme } = useTheme();

  // Inline scan button style
  const scanButtonStyle = {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.text,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -30,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = 'home';
          } else if (route.name === 'Kupon') {
            iconName = 'ticket-alt';
          } else if (route.name === 'Scan') {
            return (
              <View style={scanButtonStyle}>
                <FontAwesome5 name="qrcode" size={28} color={theme.colors.background} />
              </View>
            );
          } else if (route.name === 'Membership') {
            iconName = 'credit-card';
          } else if (route.name === 'Profile') {
            iconName = 'user';
          }

          return <FontAwesome5 name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textTertiary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopWidth: 0,
          paddingBottom: 8,
          height: 70,
          paddingTop: 8,
          elevation: 10,
          shadowColor: theme.colors.shadowColor,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Kupon" component={PointMemberScreen} options={{ tabBarLabel: 'Kupon' }} />
      <Tab.Screen name="Scan" component={QRMemberScreen} options={{ tabBarLabel: '' }} />
      <Tab.Screen
        name="Membership"
        component={NotificationScreen}
        options={{ tabBarLabel: 'Membership' }}
      />
      <Tab.Screen name="Profile" component={Profile} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
};

export default HomeWithTabs;

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
    backgroundColor: theme.colors.surface,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  membershipLevel: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '500',
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.input,
    justifyContent: 'center',
    alignItems: 'center',
  },
  membershipCard: {
    backgroundColor: theme.colors.card,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.isDarkMode ? theme.colors.border : '#FFE4CC',
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  membershipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  membershipIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  membershipHeaderText: {
    flex: 1,
  },
  membershipTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 2,
  },
  membershipSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  membershipDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginBottom: 16,
  },
  membershipDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  daftarMemberButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  daftarMemberText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
    marginRight: 8,
  },
  pointsCard: {
    backgroundColor: theme.isDarkMode ? theme.colors.card : '#1a1a1a',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  pointsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  pointsInfo: {
    marginLeft: 15,
  },
  pointsAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  pointsLabel: {
    fontSize: 14,
    color: '#CCC',
  },
  tukarButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  tukarButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  bannerSection: {
    marginTop: 25,
    marginBottom: 10,
  },
  bannerSlide: {
    width: screenWidth - 40,
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  bannerImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.border,
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: theme.colors.primary,
    width: 24,
  },
  categorySection: {
    paddingHorizontal: 20,
    marginTop: 25,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryItem: {
    alignItems: 'center',
    width: (screenWidth - 60) / 4,
    marginBottom: 20,
  },
  categoryIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    color: theme.colors.text,
    textAlign: 'center',
    fontWeight: '500',
  },
  outletSection: {
    marginTop: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  lihatSemua: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: '500',
  },
  outletScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  outletCard: {
    width: 280,
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    marginRight: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 5,
  },
  outletImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  outletOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  outletBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  outletBadgeText: {
    fontSize: 11,
    color: '#FFF',
    fontWeight: '600',
  },
  outletInfo: {
    padding: 16,
  },
  outletName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  outletTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  outletTime: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: 4,
  },
  outletDistance: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  outletAddress: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  outletActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lihatOutletButton: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  lihatOutletText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  mapButton: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: theme.isDarkMode ? theme.colors.card : '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: theme.isDarkMode ? 1 : 0,
    borderColor: theme.colors.border,
  },
  pricelistSection: {
    paddingHorizontal: 20,
    marginTop: 30,
  },
  pricelistList: {
    marginTop: 10,
  },
  pricelistCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  pricelistImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 16,
    backgroundColor: theme.colors.input,
  },
  pricelistImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  pricelistContent: {
    flex: 1,
    justifyContent: 'center',
  },
  pricelistName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 6,
  },
  pricelistPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 10,
  },
  outletAvailability: {
    marginTop: 8,
  },
  availabilityLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginBottom: 6,
  },
  outletTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  outletTag: {
    backgroundColor: theme.colors.input,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  outletTagText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.modalOverlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  modalImage: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
  },
  modalBody: {
    padding: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 24,
  },
  modalSection: {
    marginBottom: 24,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconRowText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 12,
  },
  sectionText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  closeButton: {
    backgroundColor: theme.colors.text,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    color: theme.colors.background,
    fontSize: 16,
    fontWeight: 'bold',
  },
});