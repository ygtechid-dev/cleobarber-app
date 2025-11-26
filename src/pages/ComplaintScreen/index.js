/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary } from 'react-native-image-picker';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const ComplaintScreen = ({ navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const styles = createStyles(theme);

  const [userData, setUserData] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [faqModalVisible, setFaqModalVisible] = useState(false);
  const [selectedFaq, setSelectedFaq] = useState(null);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        const user = JSON.parse(data);
        setUserData(user);
        await loadComplaints(user.id);
      }
      await loadFaqs();
    } catch (error) {
      console.log('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComplaints = async (userId) => {
    try {
      const response = await axios.get(`${API_URL}/api/complaints/user/${userId}`);
      console.log('Complaints response:', response.data);
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setComplaints(response.data.data);
      } else if (Array.isArray(response.data)) {
        setComplaints(response.data);
      } else {
        console.log('Unexpected response format:', response.data);
        setComplaints([]);
      }
    } catch (error) {
      console.log('Error loading complaints:', error);
      setComplaints([]);
    }
  };

  const loadFaqs = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/faqs`);
      console.log('FAQs response:', response.data);
      
      if (response.data.success && Array.isArray(response.data.data)) {
        setFaqs(response.data.data);
      } else if (Array.isArray(response.data)) {
        setFaqs(response.data);
      } else {
        console.log('Unexpected response format:', response.data);
        setFaqs([]);
      }
    } catch (error) {
      console.log('Error loading FAQs:', error);
      setFaqs([]);
    }
  };

  const pickImages = () => {
    launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 5,
      quality: 0.8,
    }, (response) => {
      if (response.assets) {
        setImages(response.assets);
      }
    });
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Error', 'Judul dan deskripsi keluhan harus diisi');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('user_id', userData.id);
      formData.append('title', title);
      formData.append('description', description);
      formData.append('priority', priority);

      images.forEach((image, index) => {
        formData.append('images', {
          uri: image.uri,
          type: image.type,
          name: image.fileName || `image${index}.jpg`,
        });
      });

      const response = await axios.post(`${API_URL}/api/complaints`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      console.log('Submit response:', response.data);

      Alert.alert('Sukses', 'Keluhan berhasil dikirim');
      setModalVisible(false);
      resetForm();
      loadComplaints(userData.id);
    } catch (error) {
      console.log('Error submitting complaint:', error);
      console.log('Error response:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Gagal mengirim keluhan');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority('Normal');
    setImages([]);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#FFA500';
      case 'In Progress': return '#4169E1';
      case 'Resolved': return '#32CD32';
      case 'Rejected': return '#FF4444';
      default: return '#999';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return '#FF4444';
      case 'Medium': return '#FFA500';
      case 'Normal': return '#32CD32';
      default: return '#999';
    }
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
          <FontAwesome5 name="chevron-left" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Keluhan</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>
              Pernah merasa nggak puas atau ada hal yang bikin kamu nggak nyaman?
            </Text>
            <Text style={styles.bannerText}>
              Ceritakan pengalamanmu kepada kami. Yuk bantu kami terus menjaga jaminan kepuasan pelanggan.
            </Text>
          </View>
        </View>

        {/* FAQ Card */}
        <TouchableOpacity 
          style={styles.faqCard}
          onPress={() => setFaqModalVisible(true)}
        >
          <View style={styles.faqIcon}>
            <FontAwesome5 name="question-circle" size={24} color="#4169E1" />
          </View>
          <View style={styles.faqContent}>
            <Text style={styles.faqTitle}>Butuh bantuan cepat?</Text>
            <Text style={styles.faqText}>
              Cek FAQ kami dulu, mungkin jawabannya sudah ada di sana! Hemat waktu dan dapatkan solusi instan.
            </Text>
          </View>
          <FontAwesome5 name="chevron-right" size={16} color="#4169E1" />
        </TouchableOpacity>

        {/* Submit Button */}
        <TouchableOpacity 
          style={styles.submitButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.submitButtonText}>Buat Keluhan</Text>
        </TouchableOpacity>

        {/* Complaints List */}
        <View style={styles.complaintsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Keluhan Anda</Text>
            <TouchableOpacity onPress={() => loadComplaints(userData.id)}>
              <FontAwesome5 name="sync-alt" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {!complaints || complaints.length === 0 ? (
            <View style={styles.emptyState}>
              <FontAwesome5 name="clipboard-list" size={48} color={theme.colors.border} />
              <Text style={styles.emptyText}>Belum ada keluhan</Text>
              <Text style={styles.emptySubtext}>
                Coba cek FAQ dulu atau buat keluhan baru jika diperlukan
              </Text>
            </View>
          ) : (
            complaints.map((complaint) => (
              <View key={complaint.id} style={styles.complaintCard}>
                <View style={styles.complaintHeader}>
                  <Text style={styles.complaintTitle}>{complaint.title}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(complaint.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(complaint.status) }]}>
                      {complaint.status}
                    </Text>
                  </View>
                </View>
                <Text style={styles.complaintDesc} numberOfLines={2}>
                  {complaint.description}
                </Text>
                <View style={styles.complaintFooter}>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(complaint.priority) + '20' }]}>
                    <Text style={[styles.priorityText, { color: getPriorityColor(complaint.priority) }]}>
                      {complaint.priority}
                    </Text>
                  </View>
                  <Text style={styles.complaintDate}>
                    {new Date(complaint.created_at).toLocaleDateString('id-ID')}
                  </Text>
                </View>
                {complaint.response && (
                  <View style={styles.responseBox}>
                    <Text style={styles.responseLabel}>Tanggapan:</Text>
                    <Text style={styles.responseText}>{complaint.response}</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Create Complaint Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Buat Keluhan Baru</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <FontAwesome5 name="times" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.label}>
                Judul Keluhan <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Masukkan judul keluhan"
                placeholderTextColor={theme.colors.textTertiary}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>
                Deskripsi Keluhan <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Jelaskan keluhan Anda secara detail"
                placeholderTextColor={theme.colors.textTertiary}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              <Text style={styles.label}>Prioritas</Text>
              <View style={styles.priorityContainer}>
                {['Normal', 'Medium', 'High'].map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityOption,
                      priority === p && styles.priorityOptionActive
                    ]}
                    onPress={() => setPriority(p)}
                  >
                    <Text style={[
                      styles.priorityOptionText,
                      priority === p && styles.priorityOptionTextActive
                    ]}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Lampiran Gambar (Opsional)</Text>
              <TouchableOpacity style={styles.imagePicker} onPress={pickImages}>
                <FontAwesome5 name="camera" size={32} color={theme.colors.textTertiary} />
                <Text style={styles.imagePickerText}>Tambah Gambar</Text>
                <Text style={styles.imagePickerSubtext}>
                  {images.length}/5 gambar dipilih
                </Text>
              </TouchableOpacity>

              {images.length > 0 && (
                <ScrollView horizontal style={styles.imagePreview}>
                  {images.map((img, index) => (
                    <Image key={index} source={{ uri: img.uri }} style={styles.previewImage} />
                  ))}
                </ScrollView>
              )}

              <TouchableOpacity 
                style={styles.modalSubmitButton}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.modalSubmitButtonText}>Kirim Keluhan</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* FAQ Modal */}
      <Modal
        visible={faqModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFaqModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Frequently Asked Questions</Text>
              <TouchableOpacity onPress={() => setFaqModalVisible(false)}>
                <FontAwesome5 name="times" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {!faqs || faqs.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>Belum ada FAQ</Text>
                </View>
              ) : (
                faqs.map((faq) => (
                  <TouchableOpacity
                    key={faq.id}
                    style={styles.faqItem}
                    onPress={() => setSelectedFaq(selectedFaq === faq.id ? null : faq.id)}
                  >
                    <View style={styles.faqItemHeader}>
                      <Text style={styles.faqQuestion}>{faq.question}</Text>
                      <FontAwesome5 
                        name={selectedFaq === faq.id ? "chevron-up" : "chevron-down"} 
                        size={14} 
                        color={theme.colors.textSecondary} 
                      />
                    </View>
                    {selectedFaq === faq.id && (
                      <Text style={styles.faqAnswer}>{faq.answer}</Text>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ComplaintScreen;

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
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
  scrollView: {
    flex: 1,
  },
  infoBanner: {
    backgroundColor: '#FF8C42',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  bannerContent: {
    padding: 20,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  bannerText: {
    fontSize: 14,
    color: 'white',
    lineHeight: 20,
  },
  faqCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.isDarkMode ? 'rgba(65, 105, 225, 0.15)' : '#E3F2FD',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.isDarkMode ? 'rgba(65, 105, 225, 0.3)' : 'transparent',
  },
  faqIcon: {
    marginRight: 12,
  },
  faqContent: {
    flex: 1,
  },
  faqTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4169E1',
    marginBottom: 4,
  },
  faqText: {
    fontSize: 13,
    color: theme.isDarkMode ? '#5F9EFF' : '#1565C0',
    lineHeight: 18,
  },
  submitButton: {
    backgroundColor: '#FF8C42',
    marginHorizontal: 20,
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  complaintsSection: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textTertiary,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  complaintCard: {
    backgroundColor: theme.colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  complaintHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  complaintTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  complaintDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  complaintFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  complaintDate: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  responseBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: theme.colors.input,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  responseLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  responseText: {
    fontSize: 13,
    color: theme.colors.text,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.modalOverlay,
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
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
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  modalBody: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 8,
    marginTop: 16,
  },
  required: {
    color: '#FF4444',
  },
  input: {
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  textArea: {
    height: 100,
    paddingTop: 12,
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    backgroundColor: theme.colors.input,
  },
  priorityOptionActive: {
    backgroundColor: '#FF8C42',
    borderColor: '#FF8C42',
  },
  priorityOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  priorityOptionTextActive: {
    color: '#FFF',
  },
  imagePicker: {
    backgroundColor: theme.colors.input,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  imagePickerText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: 8,
  },
  imagePickerSubtext: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 4,
  },
  imagePreview: {
    flexDirection: 'row',
    marginTop: 12,
  },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
  },
  modalSubmitButton: {
    backgroundColor: '#FF8C42',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  modalSubmitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  faqItem: {
    backgroundColor: theme.colors.input,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  faqItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginRight: 12,
  },
  faqAnswer: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
});