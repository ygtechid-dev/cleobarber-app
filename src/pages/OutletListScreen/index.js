/* eslint-disable prettier/prettier */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const OutletListScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [outlets, setOutlets] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const styles = createStyles(theme);

  useEffect(() => {
    fetchOutlets();
  }, []);

  const fetchOutlets = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/outlets?is_active=true`);
      if (response.data.success) {
        setOutlets(response.data.data);
        setFiltered(response.data.data);
      }
    } catch (error) {
      console.log('❌ Error fetch outlets:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOutlets();
  };

  const handleSearch = (text) => {
    setSearch(text);
    if (text.trim() === '') {
      setFiltered(outlets);
    } else {
      const lower = text.toLowerCase();
      const filteredData = outlets.filter((item) =>
        item.name.toLowerCase().includes(lower)
      );
      setFiltered(filteredData);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('OutletDetailScreen', { outlet: item })}
    >
      <Image
        source={{
          uri:
            item.photo_url ||
            'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=600',
        }}
        style={styles.image}
      />
      <View style={styles.cardBody}>
        <View style={styles.cardHeader}>
          <Text style={styles.name}>{item.name}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Buka</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <FontAwesome5 name="clock" size={12} color={theme.colors.textSecondary} />
          <Text style={styles.infoText}>{item.open_hours || '09:00 - 22:00'}</Text>
        </View>
        <Text style={styles.address} numberOfLines={2}>
          {item.address}
        </Text>
        <TouchableOpacity style={styles.viewButton}>
          <Text style={styles.viewText}>Lihat Detail</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={18} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Daftar Outlet</Text>
        <View style={{ width: 18 }} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchBox}>
        <FontAwesome5 name="search" size={16} color={theme.colors.textTertiary} style={{ marginRight: 10 }} />
        <TextInput
          placeholder="Cari outlet..."
          value={search}
          onChangeText={handleSearch}
          style={styles.searchInput}
          placeholderTextColor={theme.colors.placeholder}
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.emptyContainer}>
          <FontAwesome5 name="store" size={40} color={theme.colors.border} />
          <Text style={styles.emptyText}>Tidak ada outlet ditemukan</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
        />
      )}
    </View>
  );
};

export default OutletListScreen;

const createStyles = (theme) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    elevation: 3,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  searchBox: {
    flexDirection: 'row',
    backgroundColor: theme.colors.input,
    marginHorizontal: 20,
    marginVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 48,
    borderWidth: theme.isDarkMode ? 1 : 0,
    borderColor: theme.colors.border,
  },
  searchInput: { 
    flex: 1, 
    fontSize: 14, 
    color: theme.colors.text 
  },
  card: {
    backgroundColor: theme.colors.card,
    marginHorizontal: 20,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    elevation: 3,
    shadowColor: theme.colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  image: { 
    width: '100%', 
    height: 160, 
    resizeMode: 'cover' 
  },
  cardBody: { 
    padding: 16 
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: theme.colors.text, 
    flex: 1 
  },
  badge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: { 
    color: '#FFF', 
    fontSize: 11, 
    fontWeight: '600' 
  },
  infoRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 4 
  },
  infoText: { 
    fontSize: 12, 
    color: theme.colors.textSecondary, 
    marginLeft: 6 
  },
  address: { 
    fontSize: 13, 
    color: theme.colors.textSecondary, 
    lineHeight: 18, 
    marginVertical: 6 
  },
  viewButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  viewText: { 
    color: '#FFF', 
    fontWeight: '600' 
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: theme.colors.background
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: { 
    color: theme.colors.textTertiary, 
    marginTop: 12, 
    fontSize: 15 
  },
  listContainer: { 
    paddingBottom: 40 
  },
});