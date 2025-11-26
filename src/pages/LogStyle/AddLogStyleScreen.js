/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StatusBar,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { launchImageLibrary } from 'react-native-image-picker';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { uploadPhoto } from '../../helpers/uploadHelper';
import { useTheme } from '../../context/ThemeContext';

// Custom Dropdown Component
const CustomDropdown = ({ label, value, onSelect, options, placeholder, required, theme }) => {
  const styles = createDropdownStyles(theme);
  const [modalVisible, setModalVisible] = useState(false);
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <View>
      <Text style={styles.label}>
        {label} {required && <Text style={styles.required}>*</Text>}
      </Text>
      <TouchableOpacity
        style={styles.dropdownButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={[styles.dropdownText, !value && styles.placeholderText]}>
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <FontAwesome5 name="chevron-down" size={14} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <FontAwesome5 name="times" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    value === item.value && styles.selectedOption,
                  ]}
                  onPress={() => {
                    onSelect(item.value);
                    setModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      value === item.value && styles.selectedOptionText,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {value === item.value && (
                    <FontAwesome5 name="check" size={16} color="#FF8C42" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const AddLogStyleScreen = ({ navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const styles = createStyles(theme);

  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Form Data
  const [formData, setFormData] = useState({
    cut_date: new Date(),
    outlet_id: '',
    capster_id: '',
    notes: '',
    model_atas: '',
    model_samping: '',
    jenis_rambut: '',
    tekstur_rambut: '',
    ketebalan_rambut: '',
    tipe_gradasi_fade: '',
    garis_batas: '',
    guard_number_bawah: '',
    guard_number_tengah: '',
    guard_number_atas: '',
    teknik_tambahan_belakang: '',
    depan_poni: '',
    bentuk_potongan: '',
    teknik_tambahan_atas: '',
    garis_depan: '',
    garis_belakang: '',
    garis_telinga: '',
    produk_finishing: '',
    arah_styling: '',
    volume: '',
  });

  // Photos
  const [photos, setPhotos] = useState({
    photo_depan: null,
    photo_belakang: null,
    photo_samping_kiri: null,
    photo_samping_kanan: null,
    photo_serong_kiri: null,
    photo_serong_kanan: null,
    photo_belakang_serong_kiri: null,
    photo_belakang_serong_kanan: null,
  });

  // Dropdown Options
  const [outlets, setOutlets] = useState([]);
  const [capsters, setCapsters] = useState([]);

  // Dropdown Data (sama seperti sebelumnya)
  const modelAtasOptions = [
    { label: 'Crew Cut', value: 'Crew Cut' },
    { label: 'Buzz Cut', value: 'Buzz Cut' },
    { label: 'Pompadour', value: 'Pompadour' },
    { label: 'Quiff', value: 'Quiff' },
    { label: 'Slick Back', value: 'Slick Back' },
    { label: 'Side Part', value: 'Side Part' },
  ];

  const modelSampingOptions = [
    { label: 'Undercut', value: 'Undercut' },
    { label: 'Fade', value: 'Fade' },
    { label: 'Taper', value: 'Taper' },
    { label: 'Mohawk', value: 'Mohawk' },
  ];

  const jenisRambutOptions = [
    { label: 'Lurus', value: 'Lurus' },
    { label: 'Bergelombang', value: 'Bergelombang' },
    { label: 'Keriting', value: 'Keriting' },
    { label: 'Sangat Keriting', value: 'Sangat Keriting' },
  ];

  const teksturRambutOptions = [
    { label: 'Halus', value: 'Halus' },
    { label: 'Sedang', value: 'Sedang' },
    { label: 'Kasar', value: 'Kasar' },
  ];

  const ketebalanRambutOptions = [
    { label: 'Tipis', value: 'Tipis' },
    { label: 'Sedang', value: 'Sedang' },
    { label: 'Tebal', value: 'Tebal' },
  ];

  const tipeGradasiFadeOptions = [
    { label: 'Low Fade', value: 'Low Fade' },
    { label: 'Mid Fade', value: 'Mid Fade' },
    { label: 'High Fade', value: 'High Fade' },
    { label: 'Skin Fade', value: 'Skin Fade' },
    { label: 'Taper Fade', value: 'Taper Fade' },
  ];

  const garisBatasOptions = [
    { label: 'Natural', value: 'Natural' },
    { label: 'Sharp Line Up', value: 'Sharp Line Up' },
    { label: 'Soft Line Up', value: 'Soft Line Up' },
  ];

  const guardNumberOptions = [
    { label: '0 (Skin/Botak)', value: '0' },
    { label: '0.5', value: '0.5' },
    { label: '1', value: '1' },
    { label: '1.5', value: '1.5' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '4', value: '4' },
    { label: '5', value: '5' },
    { label: '6', value: '6' },
    { label: '7', value: '7' },
    { label: '8', value: '8' },
  ];

  const teknikTambahanBelakangOptions = [
    { label: 'Taper', value: 'Taper' },
    { label: 'Blocked Neckline', value: 'Blocked Neckline' },
    { label: 'Rounded Neckline', value: 'Rounded Neckline' },
    { label: 'Tapered Neckline', value: 'Tapered Neckline' },
  ];

  const depanPoniOptions = [
    { label: 'Panjang', value: 'Panjang' },
    { label: 'Sedang', value: 'Sedang' },
    { label: 'Pendek', value: 'Pendek' },
    { label: 'Side Swept', value: 'Side Swept' },
    { label: 'Textured', value: 'Textured' },
  ];

  const bentukPotonganOptions = [
    { label: 'Square/Kotak', value: 'Square' },
    { label: 'Round/Bulat', value: 'Round' },
    { label: 'Layered', value: 'Layered' },
    { label: 'Textured', value: 'Textured' },
  ];

  const teknikTambahanAtasOptions = [
    { label: 'Point Cut', value: 'Point Cut' },
    { label: 'Texturizing', value: 'Texturizing' },
    { label: 'Razor Cut', value: 'Razor Cut' },
    { label: 'Blunt Cut', value: 'Blunt Cut' },
  ];

  const garisOptions = [
    { label: 'Natural', value: 'Natural' },
    { label: 'Hard Part', value: 'Hard Part' },
    { label: 'Soft Part', value: 'Soft Part' },
    { label: 'No Part', value: 'No Part' },
  ];

  const garisBelakangOptions = [
    { label: 'Natural', value: 'Natural' },
    { label: 'Straight', value: 'Straight' },
    { label: 'Rounded', value: 'Rounded' },
    { label: 'V-Shape', value: 'V-Shape' },
  ];

  const garisTelingaOptions = [
    { label: 'Natural', value: 'Natural' },
    { label: 'Clean Around Ears', value: 'Clean Around Ears' },
    { label: 'Covering Ears', value: 'Covering Ears' },
  ];

  const produkFinishingOptions = [
    { label: 'Pomade', value: 'Pomade' },
    { label: 'Wax', value: 'Wax' },
    { label: 'Clay', value: 'Clay' },
    { label: 'Gel', value: 'Gel' },
    { label: 'Hair Spray', value: 'Hair Spray' },
    { label: 'Tanpa Produk', value: 'Tanpa Produk' },
  ];

  const arahStylingOptions = [
    { label: 'Ke Atas', value: 'Ke Atas' },
    { label: 'Ke Belakang', value: 'Ke Belakang' },
    { label: 'Ke Samping', value: 'Ke Samping' },
    { label: 'Natural/Messy', value: 'Natural/Messy' },
  ];

  const volumeOptions = [
    { label: 'High Volume', value: 'High Volume' },
    { label: 'Medium Volume', value: 'Medium Volume' },
    { label: 'Low Volume', value: 'Low Volume' },
    { label: 'Flat', value: 'Flat' },
  ];

  useEffect(() => {
    loadUserData();
    loadOutlets();
  }, []);

  useEffect(() => {
    if (formData.outlet_id) {
      loadCapsters(formData.outlet_id);
      setFormData({ ...formData, capster_id: '' });
    }
  }, [formData.outlet_id]);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        const parsedData = JSON.parse(data);
        setUserId(parsedData.id);
      }
    } catch (error) {
      console.log('Error loading user data:', error);
    }
  };

  const loadOutlets = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/hair-style-logs/options/outlets`);
      if (response.data && response.data.success) {
        setOutlets(
          response.data.data.map((outlet) => ({
            label: outlet.name,
            value: outlet.id,
          }))
        );
      }
    } catch (error) {
      console.log('Error loading outlets:', error);
    }
  };

  const loadCapsters = async (outletId) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/hair-style-logs/options/capsters/${outletId}`
      );
      if (response.data && response.data.success) {
        setCapsters(
          response.data.data.map((capster) => ({
            label: capster.name,
            value: capster.id,
          }))
        );
      }
    } catch (error) {
      console.log('Error loading capsters:', error);
      setCapsters([]);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFormData({ ...formData, cut_date: selectedDate });
    }
  };

  const uploadPhotoToServer = async (imageAsset) => {
    try {
      const formData = new FormData();
      
      formData.append('photo', {
        uri: imageAsset.uri,
        type: imageAsset.type || 'image/jpeg',
        name: imageAsset.fileName || `photo-${Date.now()}.jpg`,
      });

      const response = await axios.post(`${API_URL}/api/upload/photo`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data && response.data.success) {
        return response.data.data.url;
      }

      throw new Error('Upload gagal');
    } catch (error) {
      console.error('Error uploading photo:', error);
      throw error;
    }
  };

  const handlePhotoSelect = async (photoKey, photoLabel) => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.7,
        maxWidth: 1024,
        maxHeight: 1024,
      },
      async (response) => {
        if (response.didCancel) return;
        if (response.errorMessage) {
          Alert.alert('Error', response.errorMessage);
          return;
        }
        if (response.assets && response.assets[0]) {
          try {
            setUploading(true);
            const photoUrl = await uploadPhotoToServer(response.assets[0]);
            setPhotos({ ...photos, [photoKey]: photoUrl });
            Alert.alert('Berhasil', `Foto ${photoLabel} berhasil diupload`);
          } catch (error) {
            console.error('Upload error:', error.response?.data);
            Alert.alert('Error', 'Gagal upload foto. Silakan coba lagi.');
          } finally {
            setUploading(false);
          }
        }
      }
    );
  };

  const handleSubmit = async () => {
    if (!formData.outlet_id || !formData.capster_id) {
      Alert.alert('Error', 'Outlet dan Capster wajib dipilih');
      return;
    }

    try {
      setLoading(true);

      const submitData = {
        user_id: userId,
        outlet_id: formData.outlet_id,
        capster_id: formData.capster_id,
        cut_date: formData.cut_date.toISOString().split('T')[0],
        notes: formData.notes,
        model_atas: formData.model_atas,
        model_samping: formData.model_samping,
        jenis_rambut: formData.jenis_rambut,
        tekstur_rambut: formData.tekstur_rambut,
        ketebalan_rambut: formData.ketebalan_rambut,
        tipe_gradasi_fade: formData.tipe_gradasi_fade,
        garis_batas: formData.garis_batas,
        guard_number_bawah: formData.guard_number_bawah,
        guard_number_tengah: formData.guard_number_tengah,
        guard_number_atas: formData.guard_number_atas,
        teknik_tambahan_belakang: formData.teknik_tambahan_belakang,
        depan_poni: formData.depan_poni,
        bentuk_potongan: formData.bentuk_potongan,
        teknik_tambahan_atas: formData.teknik_tambahan_atas,
        garis_depan: formData.garis_depan,
        garis_belakang: formData.garis_belakang,
        garis_telinga: formData.garis_telinga,
        produk_finishing: formData.produk_finishing,
        arah_styling: formData.arah_styling,
        volume: formData.volume,
        ...photos,
      };

      const response = await axios.post(`${API_URL}/api/hair-style-logs`, submitData);

      if (response.data && response.data.success) {
        Alert.alert('Berhasil', 'Log style berhasil dibuat', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (error) {
      console.error('Submit error:', error);
      Alert.alert('Error', 'Gagal membuat log style. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const renderPhotoUpload = (photoKey, label) => (
    <TouchableOpacity
      key={photoKey}
      style={styles.photoUploadBox}
      onPress={() => handlePhotoSelect(photoKey, label)}
      disabled={uploading}
    >
      {photos[photoKey] ? (
        <Image source={{ uri: photos[photoKey] }} style={styles.uploadedPhoto} />
      ) : (
        <View style={styles.photoPlaceholder}>
          <FontAwesome5 name="plus" size={24} color={theme.colors.border} />
        </View>
      )}
      <Text style={styles.photoLabel} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar 
        backgroundColor={theme.colors.surface} 
        barStyle={isDarkMode ? "light-content" : "dark-content"} 
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <FontAwesome5 name="chevron-left" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Buat Log Style</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Informasi Dasar */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informasi Dasar</Text>

          <Text style={styles.label}>
            Tanggal Potong <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateText}>{formatDate(formData.cut_date)}</Text>
            <FontAwesome5 name="calendar" size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={formData.cut_date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )}

          <CustomDropdown
            label="Outlet"
            value={formData.outlet_id}
            onSelect={(value) => setFormData({ ...formData, outlet_id: value })}
            options={outlets}
            placeholder="Pilih Outlet"
            required
            theme={theme}
          />

          <CustomDropdown
            label="Capster"
            value={formData.capster_id}
            onSelect={(value) => setFormData({ ...formData, capster_id: value })}
            options={capsters}
            placeholder="Pilih Capster"
            required
            theme={theme}
          />

          <Text style={styles.label}>Catatan</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Catatan tambahan..."
            placeholderTextColor={theme.colors.textTertiary}
            multiline
            numberOfLines={4}
            value={formData.notes}
            onChangeText={(text) => setFormData({ ...formData, notes: text })}
          />
        </View>

        {/* Model Rambut */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Model Rambut</Text>

          <CustomDropdown
            label="Model Atas"
            value={formData.model_atas}
            onSelect={(value) => setFormData({ ...formData, model_atas: value })}
            options={modelAtasOptions}
            placeholder="Pilih Model Atas"
            theme={theme}
          />

          <CustomDropdown
            label="Model Samping"
            value={formData.model_samping}
            onSelect={(value) => setFormData({ ...formData, model_samping: value })}
            options={modelSampingOptions}
            placeholder="Pilih Model Samping"
            theme={theme}
          />

          <CustomDropdown
            label="Jenis Rambut"
            value={formData.jenis_rambut}
            onSelect={(value) => setFormData({ ...formData, jenis_rambut: value })}
            options={jenisRambutOptions}
            placeholder="Pilih Jenis Rambut"
            theme={theme}
          />

          <CustomDropdown
            label="Tekstur Rambut"
            value={formData.tekstur_rambut}
            onSelect={(value) => setFormData({ ...formData, tekstur_rambut: value })}
            options={teksturRambutOptions}
            placeholder="Pilih Tekstur Rambut"
            theme={theme}
          />

          <CustomDropdown
            label="Ketebalan Rambut"
            value={formData.ketebalan_rambut}
            onSelect={(value) => setFormData({ ...formData, ketebalan_rambut: value })}
            options={ketebalanRambutOptions}
            placeholder="Pilih Ketebalan Rambut"
            theme={theme}
          />
        </View>

        {/* Detail Fade */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detail Fade</Text>

          <CustomDropdown
            label="Tipe Gradasi Fade"
            value={formData.tipe_gradasi_fade}
            onSelect={(value) => setFormData({ ...formData, tipe_gradasi_fade: value })}
            options={tipeGradasiFadeOptions}
            placeholder="Pilih Tipe Gradasi Fade"
            theme={theme}
          />

          <CustomDropdown
            label="Garis Batas"
            value={formData.garis_batas}
            onSelect={(value) => setFormData({ ...formData, garis_batas: value })}
            options={garisBatasOptions}
            placeholder="Pilih Garis Batas"
            theme={theme}
          />

          <CustomDropdown
            label="Guard Number Bawah"
            value={formData.guard_number_bawah}
            onSelect={(value) => setFormData({ ...formData, guard_number_bawah: value })}
            options={guardNumberOptions}
            placeholder="Pilih Guard Number Bawah"
            theme={theme}
          />

          <CustomDropdown
            label="Guard Number Tengah"
            value={formData.guard_number_tengah}
            onSelect={(value) => setFormData({ ...formData, guard_number_tengah: value })}
            options={guardNumberOptions}
            placeholder="Pilih Guard Number Tengah"
            theme={theme}
          />

          <CustomDropdown
            label="Guard Number Atas"
            value={formData.guard_number_atas}
            onSelect={(value) => setFormData({ ...formData, guard_number_atas: value })}
            options={guardNumberOptions}
            placeholder="Pilih Guard Number Atas"
            theme={theme}
          />
        </View>

        {/* Detail Potongan */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detail Potongan</Text>

          <CustomDropdown
            label="Teknik Tambahan Belakang"
            value={formData.teknik_tambahan_belakang}
            onSelect={(value) =>
              setFormData({ ...formData, teknik_tambahan_belakang: value })
            }
            options={teknikTambahanBelakangOptions}
            placeholder="Pilih Teknik Tambahan Belakang"
            theme={theme}
          />

          <CustomDropdown
            label="Depan Poni"
            value={formData.depan_poni}
            onSelect={(value) => setFormData({ ...formData, depan_poni: value })}
            options={depanPoniOptions}
            placeholder="Pilih Depan Poni"
            theme={theme}
          />

          <CustomDropdown
            label="Bentuk Potongan"
            value={formData.bentuk_potongan}
            onSelect={(value) => setFormData({ ...formData, bentuk_potongan: value })}
            options={bentukPotonganOptions}
            placeholder="Pilih Bentuk Potongan"
            theme={theme}
          />

          <CustomDropdown
            label="Teknik Tambahan Atas"
            value={formData.teknik_tambahan_atas}
            onSelect={(value) => setFormData({ ...formData, teknik_tambahan_atas: value })}
            options={teknikTambahanAtasOptions}
            placeholder="Pilih Teknik Tambahan Atas"
            theme={theme}
          />
        </View>

        {/* Detail Garis */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detail Garis</Text>

          <CustomDropdown
            label="Garis Depan"
            value={formData.garis_depan}
            onSelect={(value) => setFormData({ ...formData, garis_depan: value })}
            options={garisOptions}
            placeholder="Pilih Garis Depan"
            theme={theme}
          />

          <CustomDropdown
            label="Garis Belakang"
            value={formData.garis_belakang}
            onSelect={(value) => setFormData({ ...formData, garis_belakang: value })}
            options={garisBelakangOptions}
            placeholder="Pilih Garis Belakang"
            theme={theme}
          />

          <CustomDropdown
            label="Garis Telinga"
            value={formData.garis_telinga}
            onSelect={(value) => setFormData({ ...formData, garis_telinga: value })}
            options={garisTelingaOptions}
            placeholder="Pilih Garis Telinga"
            theme={theme}
          />
        </View>

        {/* Styling & Finishing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Styling & Finishing</Text>

          <CustomDropdown
            label="Produk Finishing"
            value={formData.produk_finishing}
            onSelect={(value) => setFormData({ ...formData, produk_finishing: value })}
            options={produkFinishingOptions}
            placeholder="Pilih Produk Finishing"
            theme={theme}
          />

          <CustomDropdown
            label="Arah Styling"
            value={formData.arah_styling}
            onSelect={(value) => setFormData({ ...formData, arah_styling: value })}
            options={arahStylingOptions}
            placeholder="Pilih Arah Styling"
            theme={theme}
          />

          <CustomDropdown
            label="Volume"
            value={formData.volume}
            onSelect={(value) => setFormData({ ...formData, volume: value })}
            options={volumeOptions}
            placeholder="Pilih Volume"
            theme={theme}
          />
        </View>

        {/* Foto Hasil Potong */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Foto Hasil Potong</Text>
          <Text style={styles.sectionSubtitle}>
            Upload foto hasil potongan dari berbagai angle
          </Text>

          <View style={styles.photoGrid}>
            {renderPhotoUpload('photo_depan', 'Depan')}
            {renderPhotoUpload('photo_belakang', 'Belakang')}
            {renderPhotoUpload('photo_samping_kiri', 'Samping Kiri')}
            {renderPhotoUpload('photo_samping_kanan', 'Samping Kanan')}
            {renderPhotoUpload('photo_serong_kiri', 'Serong Kiri')}
            {renderPhotoUpload('photo_serong_kanan', 'Serong Kanan')}
            {renderPhotoUpload('photo_belakang_serong_kiri', 'Belakang Serong Kiri')}
            {renderPhotoUpload('photo_belakang_serong_kanan', 'Belakang Serong Kanan')}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitButton, (loading || uploading) && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading || uploading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>Buat Log Style</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Loading Overlay saat Upload */}
      {uploading && (
        <View style={styles.uploadingOverlay}>
          <View style={styles.uploadingBox}>
            <ActivityIndicator size="large" color="#FF8C42" />
            <Text style={styles.uploadingText}>Mengupload foto...</Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default AddLogStyleScreen;

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.input,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    backgroundColor: theme.colors.card,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  required: {
    color: '#FF4444',
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dateText: {
    fontSize: 15,
    color: theme.colors.text,
  },
  textArea: {
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: 15,
    color: theme.colors.text,
    textAlignVertical: 'top',
    minHeight: 100,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  photoUploadBox: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: theme.colors.input,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadedPhoto: {
    width: '100%',
    height: '85%',
    resizeMode: 'cover',
  },
  photoLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 8,
    backgroundColor: theme.colors.card,
  },
  footer: {
    padding: 20,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  submitButton: {
    backgroundColor: '#FF8C42',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: theme.colors.border,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingBox: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    minWidth: 200,
  },
  uploadingText: {
    fontSize: 16,
    color: theme.colors.text,
    marginTop: 16,
  },
});

const createDropdownStyles = (theme) => StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  required: {
    color: '#FF4444',
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dropdownText: {
    fontSize: 15,
    color: theme.colors.text,
  },
  placeholderText: {
    color: theme.colors.textTertiary,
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
    maxHeight: '70%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  selectedOption: {
    backgroundColor: theme.colors.primaryLight,
  },
  optionText: {
    fontSize: 15,
    color: theme.colors.text,
  },
  selectedOptionText: {
    color: '#FF8C42',
    fontWeight: '600',
  },
});