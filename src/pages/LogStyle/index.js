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
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const LogStyleScreen = ({ navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const styles = createStyles(theme);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState(null);

  useFocusEffect(
    React.useCallback(() => {
      loadUserData();
    }, [])
  );

  useEffect(() => {
    if (userId) {
      loadLogs();
    }
  }, [userId]);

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

  const loadLogs = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/hair-style-logs/user/${userId}`);
      if (response.data && response.data.success) {
        setLogs(response.data.data || []);
      }
    } catch (error) {
      console.log('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLogs();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleDeleteLog = async (logId) => {
    try {
      const response = await axios.delete(`${API_URL}/api/hair-style-logs/${logId}`);
      if (response.data && response.data.success) {
        loadLogs();
      }
    } catch (error) {
      console.log('Error deleting log:', error);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#FF8C42" />
        <Text style={styles.loadingText}>Memuat log style...</Text>
      </View>
    );
  }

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
        <Text style={styles.headerTitle}>Log Style Saya</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {logs.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome5 name="clipboard-list" size={60} color={theme.colors.border} />
            <Text style={styles.emptyText}>Belum ada log style</Text>
            <Text style={styles.emptySubtext}>Buat log style pertama Anda</Text>
          </View>
        ) : (
          <View style={styles.logsList}>
            {logs.map((log) => (
              <TouchableOpacity
                key={log.id}
                style={styles.logCard}
                onPress={() => navigation.navigate('LogStyleDetailScreen', { logId: log.id })}
              >
                <View style={styles.logCardHeader}>
                  <View style={styles.logDateBadge}>
                    <FontAwesome5 name="calendar" size={12} color="#FF8C42" />
                    <Text style={styles.logDate}>{formatDate(log.cut_date)}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteLog(log.id)}
                  >
                    <FontAwesome5 name="trash" size={14} color="#FF4444" />
                  </TouchableOpacity>
                </View>

                <View style={styles.logContent}>
                  {/* Photos */}
                  <View style={styles.photoGrid}>
                    {log.photo_depan && (
                      <Image source={{ uri: log.photo_depan }} style={styles.logPhoto} />
                    )}
                    {log.photo_belakang && (
                      <Image source={{ uri: log.photo_belakang }} style={styles.logPhoto} />
                    )}
                    {log.photo_samping_kiri && (
                      <Image source={{ uri: log.photo_samping_kiri }} style={styles.logPhoto} />
                    )}
                    {log.photo_samping_kanan && (
                      <Image source={{ uri: log.photo_samping_kanan }} style={styles.logPhoto} />
                    )}
                  </View>

                  {/* Outlet & Capster Info */}
                  <View style={styles.logInfo}>
                    <View style={styles.infoRow}>
                      <FontAwesome5 name="store" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.infoText}>{log.outlet?.name || '-'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <FontAwesome5 name="user" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.infoText}>{log.capster?.name || '-'}</Text>
                    </View>
                  </View>

                  {/* Style Details */}
                  <View style={styles.styleDetails}>
                    {log.model_atas && (
                      <View style={styles.styleTag}>
                        <Text style={styles.styleTagText}>{log.model_atas}</Text>
                      </View>
                    )}
                    {log.model_samping && (
                      <View style={styles.styleTag}>
                        <Text style={styles.styleTagText}>{log.model_samping}</Text>
                      </View>
                    )}
                    {log.tipe_gradasi_fade && (
                      <View style={styles.styleTag}>
                        <Text style={styles.styleTagText}>{log.tipe_gradasi_fade}</Text>
                      </View>
                    )}
                  </View>

                  {log.notes && (
                    <Text style={styles.logNotes} numberOfLines={2}>
                      {log.notes}
                    </Text>
                  )}
                </View>

                <View style={styles.logCardFooter}>
                  <Text style={styles.viewDetailText}>Lihat Detail</Text>
                  <FontAwesome5 name="chevron-right" size={14} color="#FF8C42" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => navigation.navigate('AddLogStyleScreen')}
      >
        <FontAwesome5 name="plus" size={24} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
};

export default LogStyleScreen;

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
  emptyState: {
    paddingTop: 100,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: theme.colors.textTertiary,
    marginTop: 8,
    textAlign: 'center',
  },
  logsList: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  logCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  logCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  logDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  logDate: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF8C42',
    marginLeft: 6,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logContent: {
    padding: 16,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  logPhoto: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: theme.colors.input,
  },
  logInfo: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginLeft: 8,
  },
  styleDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  styleTag: {
    backgroundColor: theme.colors.input,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  styleTagText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  logNotes: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  logCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: theme.colors.input,
  },
  viewDetailText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF8C42',
  },
  fabButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF8C42',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});