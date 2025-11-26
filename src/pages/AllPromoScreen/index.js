/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';

const AllPromosScreen = ({ navigation, route }) => {
  const { type } = route.params; // 'barber' or 'cafe'
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    loadBanners();
  }, [type]);

  const loadBanners = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/banners`);
      if (response.data) {
        const filteredBanners = response.data.filter(item => item.type === type);
        setBanners(filteredBanners);
      }
    } catch (error) {
      console.log('Error loading banners:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBannerPress = (banner) => {
    setSelectedBanner(banner);
    setShowDetailModal(true);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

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
          <FontAwesome5 name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Promo {type === 'barber' ? 'Barber' : 'Cafe'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {banners.length > 0 ? (
          banners.map((banner) => (
            <TouchableOpacity 
              key={banner.id} 
              style={styles.promoCard}
              onPress={() => handleBannerPress(banner)}
            >
              <Image 
                source={{ uri: banner.image_url }} 
                style={styles.promoImage} 
              />
              <View style={styles.promoContent}>
                <Text style={styles.promoTitle}>{banner.title}</Text>
                <View style={styles.dateRow}>
                  <FontAwesome5 name="calendar" size={14} color="#666" />
                  <Text style={styles.dateText}>
                    {formatDate(banner.start_date)} - {formatDate(banner.end_date)}
                  </Text>
                </View>
              </View>
              <View style={styles.bookmarkIcon}>
                <FontAwesome5 name="bookmark" size={20} color="#FFF" />
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <FontAwesome5 name="tags" size={48} color="#CCC" />
            <Text style={styles.emptyText}>Belum ada promo tersedia</Text>
          </View>
        )}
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
                  <Image 
                    source={{ uri: selectedBanner.image_url }} 
                    style={styles.modalImage} 
                  />
                  
                  <View style={styles.modalBody}>
                    <Text style={styles.modalTitle}>{selectedBanner.title}</Text>
                    
                    <View style={styles.modalSection}>
                      <View style={styles.iconRow}>
                        <FontAwesome5 name="calendar" size={16} color="#FF8C42" />
                        <Text style={styles.iconRowText}>Periode Promo</Text>
                      </View>
                      <Text style={styles.sectionText}>
                        {formatDate(selectedBanner.start_date)} - {formatDate(selectedBanner.end_date)}
                      </Text>
                    </View>

                    <View style={styles.modalSection}>
                      <View style={styles.iconRow}>
                        <FontAwesome5 name="tag" size={16} color="#FF8C42" />
                        <Text style={styles.iconRowText}>Kategori</Text>
                      </View>
                      <Text style={styles.sectionText}>
                        {selectedBanner.type === 'barber' ? 'Barber' : 'Cafe'}
                      </Text>
                    </View>

                    <View style={styles.modalSection}>
                      <View style={styles.iconRow}>
                        <FontAwesome5 name="info-circle" size={16} color="#FF8C42" />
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

export default AllPromosScreen;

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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  scrollContent: {
    padding: 20,
  },
  promoCard: {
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
  promoImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  promoContent: {
    padding: 16,
  },
  promoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 8,
  },
  bookmarkIcon: {
    position: 'absolute',
    top: 15,
    right: 15,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF8C42',
    justifyContent: 'center',
    alignItems: 'center',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E5E5',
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
    color: '#000',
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
    color: '#000',
    marginLeft: 12,
  },
  sectionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  closeButton: {
    backgroundColor: '#000',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});