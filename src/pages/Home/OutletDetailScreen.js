/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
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
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { WebView } from 'react-native-webview';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import Geolocation from '@react-native-community/geolocation';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const { width: screenWidth } = Dimensions.get('window');

const OutletDetailScreen = ({ route, navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const { outlet } = route.params;
  const [activeTab, setActiveTab] = useState('deskripsi');
  const [loading, setLoading] = useState(true);
  const [outletDetail, setOutletDetail] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [distance, setDistance] = useState(null);

  const styles = createStyles(theme, isDarkMode);

  useEffect(() => {
    loadOutletDetail();
    getUserLocation();
  }, []);

  const getUserLocation = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('Location permission denied');
          return;
        }
      }

      Geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ latitude, longitude });
          calculateDistance(latitude, longitude);
        },
        (error) => {
          console.log('Error getting location:', error);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    } catch (error) {
      console.log('Error requesting location permission:', error);
    }
  };

  const calculateDistance = (userLat, userLon) => {
    const outletLat = outlet.latitude || outletDetail?.latitude;
    const outletLon = outlet.longitude || outletDetail?.longitude;

    if (!outletLat || !outletLon) return;

    const R = 6371;
    const dLat = deg2rad(outletLat - userLat);
    const dLon = deg2rad(outletLon - userLon);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(userLat)) *
        Math.cos(deg2rad(outletLat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    setDistance(distance.toFixed(1));
  };

  const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
  };

  const loadOutletDetail = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/outlets/${outlet.id}/detail`);
      if (response.data && response.data.success) {
        setOutletDetail(response.data.data);
        if (userLocation) {
          calculateDistance(userLocation.latitude, userLocation.longitude);
        }
      }
    } catch (error) {
      console.log('Error loading outlet detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `Rp ${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  };

  const renderDeskripsi = () => (
    <View style={styles.tabContent}>
      <View style={styles.infoRow}>
        <FontAwesome5 name="clock" size={16} color={theme.colors.textSecondary} />
        <Text style={styles.infoText}>{outletDetail?.open_hours || '10:00 - 22:00'}</Text>
      </View>
      {outletDetail?.facilities && outletDetail.facilities.length > 0 && (
        <View style={styles.facilitiesContainer}>
          <Text style={styles.facilitiesTitle}>Fasilitas:</Text>
          <View style={styles.facilitiesTags}>
            {outletDetail.facilities.map((facility, index) => (
              <View key={index} style={styles.facilityTag}>
                <Text style={styles.facilityText}>{facility}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.pricelistContainer}>
        <Text style={styles.pricelistTitle}>Pricelist</Text>
        {outletDetail?.pricelist && outletDetail.pricelist.length > 0 ? (
          outletDetail.pricelist.map((item) => (
            <View key={item.id} style={styles.pricelistCard}>
              <View style={styles.pricelistLeft}>
                <Text style={styles.pricelistName}>{item.service_name}</Text>
                {item.description && (
                  <Text style={styles.pricelistDesc} numberOfLines={2}>
                    {item.description}
                  </Text>
                )}
              </View>
              <Text style={styles.pricelistPrice}>{formatCurrency(item.price)}</Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Tidak ada pricelist tersedia</Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderAlamat = () => {
    const lat = outletDetail?.latitude || outlet.latitude || -6.2088;
    const lon = outletDetail?.longitude || outlet.longitude || 106.8456;
    
    // Map style untuk dark mode
    const mapStyle = isDarkMode ? `
      .leaflet-tile-pane {
        filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%);
      }
      .leaflet-popup-content-wrapper {
        background: #2C2C2C;
        color: #FFFFFF;
      }
      .leaflet-popup-tip {
        background: #2C2C2C;
      }
    ` : '';

    const mapHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body { margin: 0; padding: 0; background: ${isDarkMode ? '#1E1E1E' : '#FFFFFF'}; }
          #map { width: 100%; height: 100vh; }
          ${mapStyle}
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([${lat}, ${lon}], 15);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);
          
          var marker = L.marker([${lat}, ${lon}]).addTo(map);
          marker.bindPopup("<b>${outletDetail?.name || outlet.name}</b><br>${
      outletDetail?.address || outlet.address
    }").openPopup();
        </script>
      </body>
      </html>
    `;

    return (
      <View style={styles.tabContent}>
        <View style={styles.addressCard}>
          <Text style={styles.addressTitle}>{outletDetail?.name || outlet.name}</Text>
          <Text style={styles.addressText}>{outletDetail?.address || outlet.address}</Text>
        </View>
        
        <View style={styles.mapContainer}>
          <WebView
            source={{ html: mapHTML }}
            style={styles.map}
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />
        </View>
      </View>
    );
  };

  const renderBarberman = () => (
    <View style={styles.tabContent}>
      {outletDetail?.capsters && outletDetail.capsters.length > 0 ? (
        outletDetail.capsters.map((capster) => (
          <View key={capster.id} style={styles.barbermanCard}>
            <Image
              source={{ uri: capster.photo_url || 'https://via.placeholder.com/60' }}
              style={styles.barbermanPhoto}
            />
            <View style={styles.barbermanInfo}>
              <Text style={styles.barbermanName}>{capster.name}</Text>
              {capster.specialization && (
                <Text style={styles.barbermanSpecialization}>{capster.specialization}</Text>
              )}
              <View style={styles.barbermanStats}>
                <View style={styles.statItem}>
                  <FontAwesome5 name="star" size={12} color="#FFD700" />
                  <Text style={styles.statText}>{capster.rating || '4.5'}</Text>
                </View>
                <View style={styles.statItem}>
                  <FontAwesome5 name="briefcase" size={12} color={theme.colors.textSecondary} />
                  <Text style={styles.statText}>{capster.experience_years || '0'} tahun</Text>
                </View>
              </View>
            </View>
          </View>
        ))
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Tidak ada barberman tersedia</Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Memuat detail outlet...</Text>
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
        {/* Header Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{
              uri:
                outletDetail?.photo_url ||
                outlet.photo_url ||
                'https://via.placeholder.com/600',
            }}
            style={styles.headerImage}
          />
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <FontAwesome5 name="chevron-left" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Outlet Info */}
        <View style={styles.outletInfo}>
          <View style={styles.outletHeader}>
            <View style={styles.outletHeaderLeft}>
              <Text style={styles.outletName}>{outletDetail?.name || outlet.name}</Text>
              {distance && (
                <View style={styles.distanceRow}>
                  <FontAwesome5 name="map-marker-alt" size={14} color={theme.colors.primary} />
                  <Text style={styles.outletDistance}>{distance} KM dari lokasi Anda</Text>
                </View>
              )}
            </View>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>Buka</Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'deskripsi' && styles.activeTab]}
            onPress={() => setActiveTab('deskripsi')}
          >
            <Text style={[styles.tabText, activeTab === 'deskripsi' && styles.activeTabText]}>
              Deskripsi
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'alamat' && styles.activeTab]}
            onPress={() => setActiveTab('alamat')}
          >
            <Text style={[styles.tabText, activeTab === 'alamat' && styles.activeTabText]}>
              Alamat
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'barberman' && styles.activeTab]}
            onPress={() => setActiveTab('barberman')}
          >
            <Text style={[styles.tabText, activeTab === 'barberman' && styles.activeTabText]}>
              Barberman
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'deskripsi' && renderDeskripsi()}
        {activeTab === 'alamat' && renderAlamat()}
        {activeTab === 'barberman' && renderBarberman()}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
};

export default OutletDetailScreen;

const createStyles = (theme, isDarkMode) => StyleSheet.create({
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
  imageContainer: {
    position: 'relative',
  },
  headerImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  outletInfo: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  outletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  outletHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  outletName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  outletDistance: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    marginLeft: 6,
    fontWeight: '500',
  },
  statusBadge: {
    backgroundColor: isDarkMode ? 'rgba(76, 175, 80, 0.2)' : '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: isDarkMode ? 1 : 0,
    borderColor: '#4CAF50',
  },
  statusText: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.input,
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 4,
    marginTop: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#FFF',
    fontWeight: '700',
  },
  tabContent: {
    backgroundColor: theme.colors.card,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    padding: 20,
    borderWidth: isDarkMode ? 1 : 0,
    borderColor: theme.colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginLeft: 10,
  },
  facilitiesContainer: {
    marginTop: 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  facilitiesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 10,
  },
  facilitiesTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  facilityTag: {
    backgroundColor: theme.colors.input,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  facilityText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  pricelistContainer: {
    marginTop: 20,
  },
  pricelistTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  pricelistCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.input,
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pricelistLeft: {
    flex: 1,
    marginRight: 16,
  },
  pricelistName: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 6,
  },
  pricelistDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  pricelistPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  addressCard: {
    marginBottom: 20,
  },
  addressTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  addressText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  mapContainer: {
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: isDarkMode ? 1 : 0,
    borderColor: theme.colors.border,
  },
  map: {
    flex: 1,
  },
  barbermanCard: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  barbermanPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  barbermanInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  barbermanName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  barbermanSpecialization: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 8,
  },
  barbermanStats: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textTertiary,
  },
});