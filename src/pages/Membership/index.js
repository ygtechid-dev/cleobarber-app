/* eslint-disable prettier/prettier */
import React, { useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  Animated,
  Dimensions,
  Linking,
  BackHandler,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProgressBar } from 'react-native-paper';
import { ref, get } from 'firebase/database';
import { database } from '../../config/Fire';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import Logo from '../../assets/logoloffee.png';

const { width } = Dimensions.get('window');

const Membership = ({ navigation }) => {
  const { theme, isDarkMode } = useTheme();
  const [loading, setLoading] = useState(false);
  const [parsingData, setParsingData] = useState(null);
  const [dataMember, setDataMember] = useState([]);
  const [membershipBenefits, setMembershipBenefits] = useState([]);
  const [pointNextLevel, setPointNextLevel] = useState('');
  const [progress, setProgress] = useState(0);
  const [activeTab, setActiveTab] = useState('Silver');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  const styles = React.useMemo(
    () => createStyles(theme, isDarkMode),
    [theme, isDarkMode]
  );

  // back handler
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.navigate('Beranda');
        }
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [navigation])
  );

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getData = async () => {
    setLoading(true);
    try {
      const membershipRef = ref(database, 'membership_card/');
      const benefitsRef = ref(database, 'membership_benefits/');
      const [membershipSnapshot, benefitsSnapshot] = await Promise.all([
        get(membershipRef),
        get(benefitsRef),
      ]);

      const membershipValue = membershipSnapshot.exists() ? membershipSnapshot.val() : null;
      const benefitsValue = benefitsSnapshot.exists() ? benefitsSnapshot.val() : null;

      const getDatas = await AsyncStorage.getItem('@dataSelf');
      const parsedData = JSON.parse(getDatas);
      setParsingData(parsedData[0]);

      if (membershipValue) {
        const datled = Object.values(membershipValue);
        const filtered = datled.filter(
          (e) => e.level === parsedData[0].membership_status
        );
        setDataMember(filtered);
        const pointMember = parsedData[0].point_member || 0;
        const current = filtered[0];
        if (current) {
          const next = datled.find(
            (card) =>
              parseInt(card.minpoint, 10) >
              parseInt(current.maxpoint, 10)
          );
          const progressToNext = next
            ? (pointMember - parseInt(current.minpoint, 10)) /
              (parseInt(next.minpoint, 10) -
                parseInt(current.minpoint, 10))
            : 1;
          setProgress(Math.max(0, Math.min(1, progressToNext)));
          const pointsToNext = next
            ? parseInt(next.minpoint, 10) - pointMember
            : null;
          setPointNextLevel(pointsToNext);
        }
      }

      if (benefitsValue) {
        setMembershipBenefits(Object.values(benefitsValue));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  if (!parsingData) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading membership data...</Text>
      </View>
    );
  }

  const isTemanLoffee = parsingData?.membership_status === 'TemanLoffee';
  const levelColors = {
    Silver: ['#C0C0C0', '#E8E8E8'],
    Gold: ['#FFD700', '#FFA500'],
    Platinum: ['#E5E4E2', '#B8B8B8'],
  };

  const getLevelColors = (level) =>
    isDarkMode
      ? ['#2E2E2E', '#3C3C3C']
      : levelColors[level] || ['#FFFFFF', '#F0F0F0'];

  return (
    <LinearGradient
      colors={
        isDarkMode
          ? [theme.colors.background, theme.colors.surface]
          : ['#FFFFFF', '#FFFDF8']
      }
      style={styles.container}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
          }}
        >
          <View style={styles.header}>
            <Image source={Logo} style={styles.logo} />
            {isTemanLoffee && (
              <LinearGradient
                colors={['#FFD700', '#FFA500']}
                style={styles.badge}
              >
                <FontAwesome5 name="crown" size={12} color="#8B4513" />
                <Text style={styles.badgeText}>FAMILY MEMBER</Text>
              </LinearGradient>
            )}
          </View>

          <View style={styles.memberInfo}>
            <Text style={styles.memberName}>{parsingData.namaLengkap}</Text>
            <Text style={styles.memberLevel}>
              {isTemanLoffee
                ? 'TemanLoffee VIP Member'
                : `${parsingData.membership_status || 'Silver'} Member`}
            </Text>
          </View>

          {/* Card */}
          <View style={styles.cardContainer}>
            <Image
              source={{
                uri:
                  dataMember[0]?.pict ||
                  'https://via.placeholder.com/320x200?text=Membership+Card',
              }}
              style={styles.cardImage}
            />
          </View>

          {/* Points */}
          <View style={styles.pointsContainer}>
            <LinearGradient
              colors={isDarkMode ? ['#333', '#222'] : ['#F8F8F8', '#FFF']}
              style={styles.pointsBox}
            >
              <FontAwesome5 name="coins" size={22} color="#DAA520" />
              <Text style={styles.pointsTitle}>Member Points</Text>
              <Text style={styles.pointsValue}>
                {parsingData.point_member || 0}
              </Text>
            </LinearGradient>

            <LinearGradient
              colors={isDarkMode ? ['#2a3a2a', '#1f2f1f'] : ['#E8F5E8', '#FFFFFF']}
              style={styles.pointsBox}
            >
              <FontAwesome5 name="wallet" size={22} color="#28a745" />
              <Text style={styles.pointsTitle}>Wallet Points</Text>
              <Text style={styles.walletValue}>
                {parsingData.point_wallet || 0}
              </Text>
            </LinearGradient>
          </View>

          {/* Progress */}
          {!isTemanLoffee && (
            <View style={styles.progressSection}>
              <Text style={styles.progressText}>
                🎯 {pointNextLevel} points to next level
              </Text>
              <ProgressBar
                progress={progress}
                color={'#DAA520'}
                style={styles.progressBar}
              />
              <Text style={styles.progressPercent}>
                {Math.round(progress * 100)}%
              </Text>
            </View>
          )}

          {/* Benefits */}
          {!isTemanLoffee && (
            <View style={styles.benefitsSection}>
              <Text style={styles.benefitsTitle}>Membership Benefits</Text>
              <View style={styles.tabRow}>
                {['Silver', 'Gold', 'Platinum'].map((lvl) => (
                  <TouchableOpacity
                    key={lvl}
                    onPress={() => setActiveTab(lvl)}
                    style={[
                      styles.tabButton,
                      activeTab === lvl && {
                        backgroundColor: theme.colors.primaryLight,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        {
                          color:
                            activeTab === lvl
                              ? theme.colors.text
                              : theme.colors.textSecondary,
                        },
                      ]}
                    >
                      {lvl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {membershipBenefits
                .filter((b) => b.membership_level === activeTab)
                .map((benefit, index) => (
                  <View key={index} style={styles.benefitItem}>
                    <FontAwesome5
                      name={benefit.icon || 'gift'}
                      size={18}
                      color={theme.colors.primary}
                    />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.benefitTitle}>{benefit.title}</Text>
                      <Text style={styles.benefitDesc}>
                        {benefit.description}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          )}

          {/* TemanLoffee Perks */}
          {isTemanLoffee && (
            <View style={styles.perksContainer}>
              <Text style={styles.perksTitle}>Your Exclusive Perks</Text>
              {[
                {
                  icon: 'percentage',
                  title: 'Special Discounts',
                  desc: 'Up to 20% off on all items',
                },
                {
                  icon: 'calendar-alt',
                  title: 'Priority Booking',
                  desc: 'Skip the queue, book instantly',
                },
                {
                  icon: 'concierge-bell',
                  title: 'VIP Support',
                  desc: '24/7 dedicated customer service',
                },
              ].map((perk, index) => (
                <View key={index} style={styles.perkRow}>
                  <FontAwesome5
                    name={perk.icon}
                    size={16}
                    color={theme.colors.primary}
                  />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.perkTitle}>{perk.title}</Text>
                    <Text style={styles.perkDesc}>{perk.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>
              navigation.canGoBack()
                ? navigation.goBack()
                : navigation.navigate('Beranda')
            }
          >
            <LinearGradient
              colors={
                isDarkMode
                  ? ['#DAA520', '#FFD700']
                  : [theme.colors.primary, '#FFD700']
              }
              style={styles.backButtonGradient}
            >
              <FontAwesome5 name="arrow-left" size={16} color="white" />
              <Text style={styles.backText}>
                {navigation.canGoBack() ? 'Back' : 'Back to Home'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </LinearGradient>
  );
};

export default Membership;

const createStyles = (theme, isDarkMode) =>
  StyleSheet.create({
    container: { flex: 1 },
    center: { justifyContent: 'center', alignItems: 'center' },
    loadingText: { color: theme.colors.textSecondary, marginTop: 10 },
    header: { alignItems: 'center', marginTop: 30 },
    logo: { width: 200, height: 100, resizeMode: 'contain' },
    badge: {
      marginTop: 10,
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 20,
      flexDirection: 'row',
      alignItems: 'center',
    },
    badgeText: {
      fontSize: 10,
      marginLeft: 6,
      color: '#8B4513',
      fontWeight: '700',
      letterSpacing: 1,
    },
    memberInfo: { alignItems: 'center', marginTop: 10 },
    memberName: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    memberLevel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 4,
    },
    cardContainer: {
      alignItems: 'center',
      marginTop: 20,
    },
    cardImage: {
      width: width * 0.8,
      height: 200,
      borderRadius: 16,
    },
    pointsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: 20,
    },
    pointsBox: {
      flex: 1,
      marginHorizontal: 10,
      borderRadius: 16,
      alignItems: 'center',
      padding: 20,
    },
    pointsTitle: {
      fontSize: 14,
      marginTop: 8,
      color: theme.colors.text,
    },
    pointsValue: {
      fontSize: 26,
      fontWeight: 'bold',
      color: '#DAA520',
      marginTop: 4,
    },
    walletValue: {
      fontSize: 26,
      fontWeight: 'bold',
      color: '#28a745',
      marginTop: 4,
    },
    progressSection: {
      marginHorizontal: 20,
      marginTop: 30,
      alignItems: 'center',
    },
    progressText: { color: theme.colors.text, marginBottom: 10 },
    progressBar: {
      width: '100%',
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.colors.border,
    },
    progressPercent: {
      color: theme.colors.textSecondary,
      marginTop: 6,
    },
    benefitsSection: { marginTop: 30, paddingHorizontal: 20 },
    benefitsTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 10,
    },
    tabRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 15,
    },
    tabButton: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      marginHorizontal: 5,
      alignItems: 'center',
      backgroundColor: theme.colors.input,
    },
    tabText: { fontWeight: '600' },
    benefitItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 15,
    },
    benefitTitle: { color: theme.colors.text, fontWeight: '600' },
    benefitDesc: {
      color: theme.colors.textSecondary,
      fontSize: 13,
      marginTop: 2,
    },
    perksContainer: { marginTop: 30, paddingHorizontal: 20 },
    perksTitle: {
      color: theme.colors.primary,
      fontWeight: '700',
      fontSize: 18,
      marginBottom: 10,
    },
    perkRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    perkTitle: {
      color: theme.colors.text,
      fontWeight: '600',
    },
    perkDesc: { color: theme.colors.textSecondary, fontSize: 13 },
    backButton: {
      marginTop: 40,
      alignSelf: 'center',
      width: '80%',
    },
    backButtonGradient: {
      paddingVertical: 15,
      borderRadius: 25,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
    backText: {
      color: '#FFF',
      fontSize: 16,
      fontWeight: '700',
      marginLeft: 10,
    },
  });
