/* eslint-disable prettier/prettier */
import React, { useState } from 'react';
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
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';

const MemberRegistrationScreen = ({ navigation }) => {
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [loading, setLoading] = useState(false);

  const paymentMethods = [
    {
      category: 'Virtual Account',
      methods: [
        { name: 'BCA Virtual Account', code: 'BCAVA', logo: require('../../assets/bca_logo.png') },
        { name: 'BRI Virtual Account', code: 'BRIVA', logo: require('../../assets/bri_logo.png') },
        { name: 'BNI Virtual Account', code: 'BNIVA', logo: require('../../assets/bni_logo.png') },
        { name: 'Mandiri Virtual Account', code: 'MANDIRIVA', logo: require('../../assets/mandiri_logo.png') },
      ]
    },
    {
      category: 'E-Wallet',
      methods: [
        { name: 'QRIS', code: 'QRIS', logo: require('../../assets/qris_logo.png') },
      ]
    },
    {
      category: 'Convenience Store',
      methods: [
        { name: 'Alfamart', code: 'ALFAMART', logo: require('../../assets/alfamart_logo.png') },
        { name: 'Indomaret', code: 'INDOMARET', logo: require('../../assets/indomaret_logo.png') },
      ]
    }
  ];

  const handlePaymentSelect = (method) => {
    setSelectedPayment(method);
  };

  const getUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        return JSON.parse(data);
      }
      return null;
    } catch (error) {
      console.log('Error getting user data:', error);
      return null;
    }
  };

  const handleProceedPayment = async () => {
    if (!selectedPayment) {
      Alert.alert('Pilih Metode Pembayaran', 'Silakan pilih metode pembayaran terlebih dahulu');
      return;
    }

    setLoading(true);

    try {
      const userData = await getUserData();
      if (!userData) {
        Alert.alert('Error', 'Data user tidak ditemukan');
        setLoading(false);
        return;
      }

      // Create transaction
      const response = await axios.post(`${API_URL}/api/tripay/create-transaction`, {
        method: selectedPayment.code,
        amount: 20000,
        customer_name: userData.name || 'Member',
        customer_email: userData.email || 'member@example.com',
        customer_phone: userData.phone || '08123456789',
        order_items: [
          {
            name: 'Membership Registration Fee',
            price: 20000,
            quantity: 1
          }
        ]
      });

      if (response.data.success && response.data.data?.checkout_url) {
        setLoading(false);
        // Navigate to WebView
        navigation.navigate('MemberPaymentWebView', {
          checkoutUrl: response.data.data.checkout_url,
          paymentMethod: selectedPayment.name,
          amount: 20000,
          reference: response.data.data.reference,
          userData: userData
        });
      } else {
        throw new Error(response.data.message || 'Gagal membuat transaksi');
      }

    } catch (error) {
      setLoading(false);
      console.error('Payment error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Gagal memproses pembayaran');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={20} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Daftar Member</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Info Card */}
        <View style={styles.infoCard}>
          <FontAwesome5 name="info-circle" size={24} color="#3B82F6" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Biaya Pendaftaran Member</Text>
            <Text style={styles.infoDesc}>
              Dengan menjadi member, Anda akan mendapatkan akses ke berbagai promo eksklusif dan point reward
            </Text>
          </View>
        </View>

        {/* Amount Display */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>Total Pembayaran</Text>
          <Text style={styles.amountValue}>Rp 20.000</Text>
          <Text style={styles.amountNote}>Biaya pendaftaran member (tidak dapat dikembalikan)</Text>
        </View>

        {/* Payment Methods */}
        <View style={styles.paymentSection}>
          <Text style={styles.sectionTitle}>Pilih Metode Pembayaran</Text>
          
          {paymentMethods.map((category, idx) => (
            <View key={idx} style={styles.categoryContainer}>
              <Text style={styles.categoryTitle}>{category.category}</Text>
              {category.methods.map((method, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.paymentItem,
                    selectedPayment?.code === method.code && styles.paymentItemSelected
                  ]}
                  onPress={() => handlePaymentSelect(method)}
                >
                  <View style={styles.paymentLeft}>
                    <Image source={method.logo} style={styles.paymentLogo} />
                    <Text style={styles.paymentName}>{method.name}</Text>
                  </View>
                  {selectedPayment?.code === method.code && (
                    <FontAwesome5 name="check-circle" size={20} color="#FF8C42" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[styles.proceedButton, !selectedPayment && styles.proceedButtonDisabled]}
          onPress={handleProceedPayment}
          disabled={!selectedPayment || loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.proceedButtonText}>Bayar Sekarang</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default MemberRegistrationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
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
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 18,
  },
  amountCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  amountNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  paymentSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  categoryContainer: {
    marginBottom: 20,
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  paymentItem: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  paymentItemSelected: {
    borderColor: '#FF8C42',
    backgroundColor: '#FFF5E6',
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentLogo: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
    marginRight: 12,
  },
  paymentName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  bottomContainer: {
    padding: 20,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  proceedButton: {
    backgroundColor: '#FF8C42',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  proceedButtonDisabled: {
    backgroundColor: '#CCC',
  },
  proceedButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
});