/* eslint-disable prettier/prettier */
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { WebView } from 'react-native-webview';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../context/APIUrl';

const MemberPaymentWebView = ({ route, navigation }) => {
  const { checkoutUrl, paymentMethod, amount, reference, userData } = route.params;
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const webViewRef = useRef(null);

  const extractReferenceFromUrl = (url) => {
    try {
      const uri = new URL(url);
      
      // Coba berbagai parameter
      if (uri.searchParams.has('tripay_reference')) {
        return uri.searchParams.get('tripay_reference');
      }
      if (uri.searchParams.has('reference')) {
        return uri.searchParams.get('reference');
      }
      if (uri.searchParams.has('tripay_merchant_ref')) {
        return uri.searchParams.get('tripay_merchant_ref');
      }
      
      // Cek path segments
      const segments = uri.pathname.split('/');
      const lastSegment = segments[segments.length - 1];
      if (lastSegment.startsWith('T') && lastSegment.length > 5) {
        return lastSegment;
      }
      
    } catch (e) {
      console.log('Error extracting reference:', e);
    }
    return reference;
  };

  const isSuccessUrl = (url) => {
    return url.includes('success') || 
           url.includes('completed') ||
           url.includes('/tripay/success') ||
           url.includes('status=success');
  };

  const isFailureUrl = (url) => {
    return url.includes('failed') || 
           url.includes('cancelled') ||
           url.includes('/tripay/failed') ||
           url.includes('status=failed');
  };

  const checkPaymentStatus = async (txReference) => {
    try {
      console.log('Checking payment status for:', txReference);
      
      const response = await axios.get(`${API_URL}/api/tripay/status/${txReference}`);
      
      console.log('Payment status response:', response.data);
      
      if (response.data.success) {
        const status = response.data.data?.status;
        
        if (status === 'PAID') {
          return { success: true, status: 'PAID' };
        } else {
          return { success: false, status: status, message: 'Pembayaran belum selesai' };
        }
      }
      
      return { success: false, message: 'Gagal mengecek status' };
      
    } catch (error) {
      console.error('Error checking payment status:', error);
      return { success: false, message: error.message };
    }
  };

  const upgradeMembership = async () => {
    try {
      console.log('Upgrading membership for user:', userData);
      
      const response = await axios.post(`${API_URL}/api/upgrade-membership`, {
        user_id: userData.id,
        phone: userData.phone,
        payment_reference: reference
      });

      console.log('Upgrade response:', response.data);

      if (response.data.success) {
        // Update local storage
        const updatedUserData = {
          ...userData,
          membership_level: 'Silver'
        };
        await AsyncStorage.setItem('@dataSelf', JSON.stringify(updatedUserData));
        
        return { success: true };
      }

      return { success: false, message: response.data.message };

    } catch (error) {
      console.error('Error upgrading membership:', error);
      return { success: false, message: error.message };
    }
  };

  const handlePaymentSuccess = async (txReference) => {
    if (processing) return;
    
    setProcessing(true);
    
    // Show processing dialog
    Alert.alert(
      'Memproses Pembayaran',
      'Mohon tunggu, sedang memproses pembayaran Anda...',
      [],
      { cancelable: false }
    );

    try {
      // 1. Check payment status
      const statusResult = await checkPaymentStatus(txReference);
      
      if (!statusResult.success || statusResult.status !== 'PAID') {
        Alert.alert(
          'Pembayaran Belum Selesai',
          'Pembayaran Anda belum terdeteksi. Silakan coba refresh atau hubungi customer service.',
          [
            {
              text: 'Refresh',
              onPress: () => {
                setProcessing(false);
                webViewRef.current?.reload();
              }
            },
            {
              text: 'Kembali',
              onPress: () => {
                setProcessing(false);
                navigation.goBack();
              }
            }
          ]
        );
        return;
      }

      // 2. Upgrade membership
      const upgradeResult = await upgradeMembership();
      
      if (upgradeResult.success) {
        Alert.alert(
          'Selamat! 🎉',
          'Pembayaran berhasil! Anda sekarang adalah member Cleo Barber Coffee.',
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.navigate('Home');
              }
            }
          ]
        );
      } else {
        Alert.alert(
          'Pembayaran Berhasil',
          'Pembayaran Anda berhasil. Membership akan diaktifkan segera.',
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.navigate('Home');
              }
            }
          ]
        );
      }

    } catch (error) {
      console.error('Error processing payment:', error);
      Alert.alert(
        'Error',
        'Terjadi kesalahan saat memproses pembayaran. Silakan hubungi customer service.',
        [
          {
            text: 'OK',
            onPress: () => {
              setProcessing(false);
              navigation.goBack();
            }
          }
        ]
      );
    }
  };

  const handlePaymentFailed = () => {
    Alert.alert(
      'Pembayaran Gagal',
      'Pembayaran dibatalkan atau gagal. Silakan coba lagi.',
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack()
        }
      ]
    );
  };

  const handleNavigationStateChange = (navState) => {
    const { url } = navState;
    console.log('Navigation to:', url);
    
    const txReference = extractReferenceFromUrl(url);
    
    if (isSuccessUrl(url)) {
      handlePaymentSuccess(txReference);
    } else if (isFailureUrl(url)) {
      handlePaymentFailed();
    }
  };

  const showExitDialog = () => {
    Alert.alert(
      'Batalkan Pembayaran?',
      'Apakah Anda yakin ingin membatalkan proses pembayaran?',
      [
        {
          text: 'Tidak',
          style: 'cancel'
        },
        {
          text: 'Ya, Batalkan',
          onPress: () => navigation.goBack(),
          style: 'destructive'
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={showExitDialog}>
          <FontAwesome5 name="arrow-left" size={20} color="#000" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Pembayaran Member</Text>
          <Text style={styles.headerSubtitle}>{paymentMethod} • Rp 20.000</Text>
        </View>
        <TouchableOpacity onPress={() => webViewRef.current?.reload()}>
          <FontAwesome5 name="sync-alt" size={18} color="#000" />
        </TouchableOpacity>
      </View>

      {/* WebView */}
      <WebView
        ref={webViewRef}
        source={{ uri: checkoutUrl }}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={handleNavigationStateChange}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FF8C42" />
            <Text style={styles.loadingText}>Memuat halaman pembayaran...</Text>
          </View>
        )}
      />

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FF8C42" />
          <Text style={styles.loadingText}>Memuat...</Text>
        </View>
      )}

      {/* Processing Modal */}
      <Modal visible={processing} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ActivityIndicator size="large" color="#FF8C42" />
            <Text style={styles.modalText}>Memproses pembayaran...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default MemberPaymentWebView;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    minWidth: 200,
  },
  modalText: {
    marginTop: 16,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
});