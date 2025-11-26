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
  ActivityIndicator,
  Alert,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary } from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';

const EditProfileScreen = ({ navigation }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [openDatePicker, setOpenDatePicker] = useState(false);
  const [date, setDate] = useState(new Date());

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        const user = JSON.parse(data);
        setUserData(user);
        setName(user.name || '');
        setEmail(user.email || '');
        setPhone(user.phone || '');
        setBirthDate(user.birth_date || '');
        setProfileImage(user.img_profile || null);
        
        // Set date picker jika ada birth_date
        if (user.birth_date) {
          try {
            const [day, month, year] = user.birth_date.split('/');
            const parsedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
            
            // Validasi tanggal
            if (!isNaN(parsedDate.getTime())) {
              setDate(parsedDate);
            }
          } catch (error) {
            console.log('Error parsing birth date:', error);
          }
        }
      }
    } catch (error) {
      console.log('Error loading user data:', error);
    }
  };

  const handleImagePicker = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
    };

    launchImageLibrary(options, (response) => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.error) {
        console.log('ImagePicker Error: ', response.error);
        Alert.alert('Error', 'Gagal memilih gambar');
      } else if (response.assets && response.assets[0]) {
        const asset = response.assets[0];
        setProfileImage(asset.uri);
        setSelectedImage(asset);
      }
    });
  };

  const handleDateConfirm = (selectedDate) => {
    setOpenDatePicker(false);
    setDate(selectedDate);
    
    // Format tanggal ke DD/MM/YYYY
    const day = selectedDate.getDate().toString().padStart(2, '0');
    const month = (selectedDate.getMonth() + 1).toString().padStart(2, '0');
    const year = selectedDate.getFullYear();
    setBirthDate(`${day}/${month}/${year}`);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Nama tidak boleh kosong');
      return;
    }

    setLoading(true);
    try {
      let photoUrl = null;

      // Upload foto ke server jika ada foto baru
      if (selectedImage) {
        const formData = new FormData();
        formData.append('photo', {
          uri: selectedImage.uri,
          type: selectedImage.type,
          name: selectedImage.fileName || 'profile.jpg',
        });

        const uploadResponse = await fetch('https://ygtechdev.my.id/upload', {
          method: 'POST',
          body: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        const uploadResult = await uploadResponse.json();
        
        if (uploadResult.fileUrl) {
          photoUrl = uploadResult.fileUrl;
        } else {
          Alert.alert('Error', 'Gagal upload foto');
          setLoading(false);
          return;
        }
      }

      // Update profile dengan URL foto
      const requestData = {
        name: name.trim(),
        birth_date: birthDate,
        phone: phone,
      };

      // Kirim URL foto jika berhasil diupload
      if (photoUrl) {
        requestData.photo = photoUrl;
      }

      const response = await axios.put(
        `${API_URL}/api/users/${userData.id}/edit-profile`,
        requestData
      );

      if (response.data.success) {
        // Update AsyncStorage dengan data baru
        const updatedUserData = {
          ...userData,
          ...response.data.data,
        };
        await AsyncStorage.setItem('@dataSelf', JSON.stringify(updatedUserData));

        Alert.alert('Sukses', 'Profil berhasil diperbarui', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
      }
    } catch (error) {
      console.log('Error updating profile:', error);
      Alert.alert('Error', error.response?.data?.message || 'Gagal memperbarui profil');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Personal Information</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Photo Section */}
        <View style={styles.photoSection}>
          <TouchableOpacity onPress={handleImagePicker} style={styles.photoContainer}>
            <Image
              source={{ 
                uri: profileImage || 'https://via.placeholder.com/150' 
              }}
              style={styles.profilePhoto}
            />
            <View style={styles.editPhotoIcon}>
              <FontAwesome5 name="pen" size={16} color="#FFF" />
            </View>
          </TouchableOpacity>
          
          <Text style={styles.photoTitle}>Upload Profile Photo</Text>
          <Text style={styles.photoSubtitle}>Upload Profile Photo PNG, JPG Max 10mb.</Text>
        </View>

        {/* Form Fields */}
        <View style={styles.formContainer}>
          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor="#999"
            />
          </View>

          {/* Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.phoneInput}>
              <View style={styles.countryCode}>
                <Image
                  source={{ uri: 'https://flagcdn.com/w40/id.png' }}
                  style={styles.flagIcon}
                />
              </View>
              <TextInput
                style={styles.phoneTextInput}
                value={phone}
                onChangeText={setPhone}
                placeholder="+62 812 3456 7890"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Birth Date */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Birth Date (Optional)</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setOpenDatePicker(true)}
            >
              <Text style={[styles.dateText, !birthDate && styles.placeholderText]}>
                {birthDate || 'DD/MM/YYYY'}
              </Text>
              <FontAwesome5 name="calendar" size={16} color="#666" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Save Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.saveButtonText}>Simpan</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Date Picker */}
      <DatePicker
        modal
        open={openDatePicker}
        date={date}
        mode="date"
        onConfirm={handleDateConfirm}
        onCancel={() => setOpenDatePicker(false)}
        maximumDate={new Date()}
        title="Pilih Tanggal Lahir"
        confirmText="Pilih"
        cancelText="Batal"
      />
    </View>
  );
};

export default EditProfileScreen;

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
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  photoSection: {
    backgroundColor: '#FFF',
    paddingVertical: 32,
    alignItems: 'center',
    marginBottom: 16,
  },
  photoContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profilePhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#E5E5E5',
  },
  editPhotoIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF8C42',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
  },
  photoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  photoSubtitle: {
    fontSize: 14,
    color: '#999',
  },
  formContainer: {
    paddingHorizontal: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: '#999',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#000',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  phoneInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  countryCode: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  flagIcon: {
    width: 24,
    height: 16,
    borderRadius: 2,
  },
  phoneTextInput: {
    flex: 1,
    paddingVertical: 14,
    paddingRight: 16,
    fontSize: 16,
    color: '#000',
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  dateText: {
    fontSize: 16,
    color: '#000',
  },
  placeholderText: {
    color: '#999',
  },
  buttonContainer: {
    padding: 20,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  saveButton: {
    backgroundColor: '#000',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});