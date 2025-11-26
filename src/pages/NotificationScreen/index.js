/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useTheme } from '../../context/ThemeContext';

const MembershipPage = ({ navigation }) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const [membershipLevels, setMembershipLevels] = useState([]);
  const [userData, setUserData] = useState(null);
  const [pointHistory, setPointHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserData();
    fetchMembershipLevels();
  }, []);

  useEffect(() => {
    if (userData?.id) {
      loadPointHistory();
    }
  }, [userData]);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('@dataSelf');
      if (data) {
        setUserData(JSON.parse(data));
      }
    } catch (error) {
      console.log('Error loading user data:', error);
    }
  };

  const fetchMembershipLevels = async () => {
    try {
      const response = await axios.get('https://api.cleobarbercoffee.id/api/membership-levels');
      setMembershipLevels(response.data);
    } catch (error) {
      console.log('Error fetching membership levels:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPointHistory = async () => {
    try {
      const [barberResponse, cafeResponse] = await Promise.all([
        axios.get(`${API_URL}/api/user-redeemed-rewards/${userData.id}`),
        axios.get(`${API_URL}/api/user-redeemed-cafe-rewards/${userData.id}`)
      ]);

      const barberHistory = (barberResponse.data || []).map(item => ({
        id: `barber-${item.id}`,
        type: 'Barber Reward',
        item: item.rewards?.name || 'Barber Item',
        date: new Date(item.redeemed_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        points: item.points_spent,
        icon: 'cut'
      }));

      const cafeHistory = (cafeResponse.data || []).map(item => ({
        id: `cafe-${item.id}`,
        type: 'Cafe Reward',
        item: item.rewards?.name || 'Cafe Item',
        date: new Date(item.redeemed_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        points: item.points_spent,
        icon: 'coffee'
      }));

      const combined = [...barberHistory, ...cafeHistory]
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      setPointHistory(combined);
    } catch (error) {
      console.log('Error loading point history:', error);
    }
  };

  const getCurrentLevel = () => {
    if (!membershipLevels.length || !userData) return null;
    return membershipLevels.find(level => level.name === userData.membership_level);
  };

  const getNextLevel = () => {
    const currentLevel = getCurrentLevel();
    if (!currentLevel) return null;
    
    const currentIndex = membershipLevels.findIndex(l => l.id === currentLevel.id);
    return currentIndex < membershipLevels.length - 1 ? membershipLevels[currentIndex + 1] : null;
  };

  const getPointsToNextLevel = () => {
    const nextLevel = getNextLevel();
    if (!nextLevel) return 0;
    return Math.max(0, nextLevel.min_points - (userData?.point_wallet || 0));
  };

  const getProgressPercentage = () => {
    const currentLevel = getCurrentLevel();
    const nextLevel = getNextLevel();
    
    if (!currentLevel || !nextLevel || !userData) return 100;
    
    const pointsInCurrentLevel = userData.point_wallet - currentLevel.min_points;
    const pointsNeededForNext = nextLevel.min_points - currentLevel.min_points;
    
    return Math.min(100, Math.max(0, (pointsInCurrentLevel / pointsNeededForNext) * 100));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF8C42" />
      </View>
    );
  }

  const currentLevel = getCurrentLevel();
  const nextLevel = getNextLevel();
  const pointsToNext = getPointsToNextLevel();
  const progressPercentage = getProgressPercentage();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Membership</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Membership Card */}
        <View style={styles.membershipCard}>
          {/* Profile Section */}
          <View style={styles.profileSection}>
            <View style={styles.profileLeft}>
              <Image
                source={{ uri: userData?.img_profile || 'https://via.placeholder.com/80' }}
                style={styles.profileImage}
              />
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{userData?.name || 'User'}</Text>
                <View style={styles.levelBadge}>
                  <FontAwesome5 name="star" size={14} color="#FF8C42" />
                  <Text style={styles.levelText}>{userData?.membership_level || 'Silver'}</Text>
                </View>
              </View>
            </View>
            <View style={styles.pointsBadge}>
              <FontAwesome5 name="coins" size={18} color="#FF8C42" />
              <View style={styles.pointsInfo}>
                <Text style={styles.pointsLabel}>Total Points</Text>
                <Text style={styles.pointsValue}>{userData?.point_wallet || 0}</Text>
              </View>
            </View>
          </View>

          {/* Progress to Next Level */}
          {nextLevel && (
            <View style={styles.progressContainer}>
              <View style={styles.progressHeader}>
                <View>
                  <Text style={styles.progressLabel}>Progress to {nextLevel.name}</Text>
                  <Text style={styles.progressPoints}>
                    {pointsToNext > 0 ? `${pointsToNext} points to go` : 'Level Max!'}
                  </Text>
                </View>
                <FontAwesome5 name="chart-line" size={24} color="#FF8C42" />
              </View>

              {/* Progress Bar */}
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${progressPercentage}%` }]} />
              </View>

              {/* Level Milestones */}
              <View style={styles.milestones}>
                {membershipLevels.map((level) => (
                  <View key={level.id} style={styles.milestone}>
                    <View style={[
                      styles.milestoneCircle,
                      (userData?.point_wallet || 0) >= level.min_points && styles.milestoneCircleActive
                    ]}>
                      <FontAwesome5 
                        name="star" 
                        size={14} 
                        color={(userData?.point_wallet || 0) >= level.min_points ? '#FFF' : '#666'} 
                      />
                    </View>
                    <Text style={[
                      styles.milestoneLabel,
                      (userData?.point_wallet || 0) >= level.min_points && styles.milestoneLabelActive
                    ]}>
                      {level.name}
                    </Text>
                    <Text style={styles.milestonePoints}>{level.min_points}pts</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Current Benefits */}
          {currentLevel && (
            <View style={styles.benefitsContainer}>
              <Text style={styles.benefitsTitle}>Your Benefits:</Text>
              <Text style={styles.benefitsText}>{currentLevel.benefits}</Text>
            </View>
          )}
        </View>

        {/* All Membership Levels */}
        <View style={styles.tiersSection}>
          <View style={styles.tiersSectionHeader}>
            <FontAwesome5 name="award" size={22} color="#FF8C42" />
            <Text style={styles.tiersSectionTitle}>Membership Tiers</Text>
          </View>

          {membershipLevels.map((level) => (
            <View 
              key={level.id}
              style={[
                styles.tierCard,
                level.name === userData?.membership_level && styles.tierCardActive
              ]}
            >
              <View style={styles.tierHeader}>
                <View style={styles.tierLeft}>
                  <View style={[
                    styles.tierIcon,
                    level.name === userData?.membership_level && styles.tierIconActive
                  ]}>
                    <FontAwesome5 
                      name="star" 
                      size={20} 
                      color={level.name === userData?.membership_level ? '#FFF' : '#666'} 
                    />
                  </View>
                  <View>
                    <Text style={styles.tierName}>{level.name}</Text>
                    <Text style={styles.tierMinPoints}>{level.min_points} points required</Text>
                  </View>
                </View>
                {level.name === userData?.membership_level && (
                  <View style={styles.currentBadge}>
                    <Text style={styles.currentBadgeText}>Current</Text>
                  </View>
                )}
              </View>
              <Text style={styles.tierBenefits}>{level.benefits}</Text>
            </View>
          ))}
        </View>

        {/* Point History */}
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Riwayat Poin</Text>

          {pointHistory.length === 0 ? (
            <View style={styles.emptyState}>
              <FontAwesome5 name="gift" size={48} color="#CCC" />
              <Text style={styles.emptyText}>Belum ada riwayat penukaran poin</Text>
            </View>
          ) : (
            pointHistory.map((item) => (
              <View key={item.id} style={styles.historyItem}>
                <View style={styles.historyIconContainer}>
                  <FontAwesome5 name={item.icon} size={20} color="#FF8C42" />
                </View>
                <View style={styles.historyContent}>
                  <Text style={styles.historyType}>{item.type}</Text>
                  <Text style={styles.historyItemText}>{item.item}</Text>
                  <Text style={styles.historyDate}>{item.date}</Text>
                </View>
                <View style={styles.historyPointsContainer}>
                  <FontAwesome5 name="coins" size={16} color="#FF8C42" />
                  <Text style={styles.historyPoints}>{item.points}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

export default MembershipPage;

const createStyles = (theme) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: theme.colors.background
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingVertical: 16, 
    backgroundColor: theme.colors.surface 
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: theme.colors.text 
  },
  scrollView: { flex: 1 },
  membershipCard: { 
    backgroundColor: theme.isDarkMode ? theme.colors.card : '#1a1a1a',
    marginHorizontal: 20, 
    marginTop: 20, 
    borderRadius: 20, 
    padding: 20, 
    borderWidth: 2, 
    borderColor: '#FF8C42' 
  },
  profileSection: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  profileLeft: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    flex: 1 
  },
  profileImage: { 
    width: 70, 
    height: 70, 
    borderRadius: 35, 
    borderWidth: 3, 
    borderColor: '#FF8C42' 
  },
  profileInfo: { 
    marginLeft: 12, 
    flex: 1 
  },
  profileName: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#FFF', 
    marginBottom: 4 
  },
  levelBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6 
  },
  levelText: { 
    fontSize: 14, 
    color: '#FF8C42', 
    fontWeight: '600' 
  },
  pointsBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: theme.isDarkMode ? '#2a2a2a' : 'rgba(255, 140, 66, 0.15)',
    paddingHorizontal: 12, 
    paddingVertical: 10, 
    borderRadius: 12, 
    gap: 8 
  },
  pointsInfo: { 
    alignItems: 'flex-end' 
  },
  pointsLabel: { 
    fontSize: 10, 
    color: '#999', 
    marginBottom: 2 
  },
  pointsValue: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#FFF' 
  },
  progressContainer: { 
    backgroundColor: theme.isDarkMode ? '#2a2a2a' : 'rgba(42, 42, 42, 0.8)',
    borderRadius: 16, 
    padding: 16, 
    marginBottom: 16 
  },
  progressHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  progressLabel: { 
    fontSize: 12, 
    color: '#999', 
    marginBottom: 4 
  },
  progressPoints: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: '#FFF' 
  },
  progressBarBg: { 
    height: 8, 
    backgroundColor: '#3a3a3a', 
    borderRadius: 4, 
    marginBottom: 20, 
    overflow: 'hidden' 
  },
  progressBarFill: { 
    height: '100%', 
    backgroundColor: '#FF8C42', 
    borderRadius: 4 
  },
  milestones: { 
    flexDirection: 'row', 
    justifyContent: 'space-between' 
  },
  milestone: { 
    alignItems: 'center' 
  },
  milestoneCircle: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: '#3a3a3a', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 6 
  },
  milestoneCircleActive: { 
    backgroundColor: '#FF8C42' 
  },
  milestoneLabel: { 
    fontSize: 11, 
    color: '#999', 
    fontWeight: '600', 
    marginBottom: 2 
  },
  milestoneLabelActive: { 
    color: '#FF8C42' 
  },
  milestonePoints: { 
    fontSize: 10, 
    color: '#666' 
  },
  benefitsContainer: { 
    backgroundColor: 'rgba(255, 140, 66, 0.15)', 
    borderWidth: 1, 
    borderColor: 'rgba(255, 140, 66, 0.3)', 
    borderRadius: 12, 
    padding: 12 
  },
  benefitsTitle: { 
    fontSize: 12, 
    fontWeight: '600', 
    color: '#FF8C42', 
    marginBottom: 4 
  },
  benefitsText: { 
    fontSize: 12, 
    color: '#CCC', 
    lineHeight: 18 
  },
  tiersSection: { 
    backgroundColor: theme.colors.card,
    marginHorizontal: 20, 
    marginTop: 20, 
    borderRadius: 20, 
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  tiersSectionHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 12, 
    marginBottom: 16 
  },
  tiersSectionTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: theme.colors.text 
  },
  tierCard: { 
    backgroundColor: theme.colors.input,
    borderWidth: 2, 
    borderColor: theme.colors.border,
    borderRadius: 16, 
    padding: 16, 
    marginBottom: 12 
  },
  tierCardActive: { 
    backgroundColor: theme.isDarkMode ? 'rgba(255, 140, 66, 0.1)' : '#FFF5E6',
    borderColor: '#FF8C42' 
  },
  tierHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 12 
  },
  tierLeft: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 12, 
    flex: 1 
  },
  tierIcon: { 
    width: 44, 
    height: 44, 
    borderRadius: 22, 
    backgroundColor: theme.colors.border,
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  tierIconActive: { 
    backgroundColor: '#FF8C42' 
  },
  tierName: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: theme.colors.text 
  },
  tierMinPoints: { 
    fontSize: 12, 
    color: theme.colors.textSecondary,
    marginTop: 2 
  },
  currentBadge: { 
    backgroundColor: '#FF8C42', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 12 
  },
  currentBadgeText: { 
    color: '#FFF', 
    fontSize: 11, 
    fontWeight: 'bold' 
  },
  tierBenefits: { 
    fontSize: 13, 
    color: theme.colors.textSecondary,
    lineHeight: 20 
  },
  historySection: { 
    marginHorizontal: 20, 
    marginTop: 20 
  },
  historyTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: theme.colors.text,
    marginBottom: 16 
  },
  emptyState: { 
    alignItems: 'center', 
    paddingVertical: 40, 
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  emptyText: { 
    fontSize: 14, 
    color: theme.colors.textTertiary,
    marginTop: 12 
  },
  historyItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: theme.colors.card,
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  historyIconContainer: { 
    width: 48, 
    height: 48, 
    borderRadius: 24, 
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 12 
  },
  historyContent: { 
    flex: 1 
  },
  historyType: { 
    fontSize: 12, 
    fontWeight: 'bold', 
    color: '#FF8C42', 
    marginBottom: 2 
  },
  historyItemText: { 
    fontSize: 14, 
    color: theme.colors.text,
    marginBottom: 2, 
    fontWeight: '500' 
  },
  historyDate: { 
    fontSize: 11, 
    color: theme.colors.textTertiary
  },
  historyPointsContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 8, 
    gap: 6 
  },
  historyPoints: { 
    fontSize: 15, 
    fontWeight: 'bold', 
    color: '#FF8C42' 
  },
});