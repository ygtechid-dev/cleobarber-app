import React, { useEffect } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import Logo from '../../assets/cleobarberlogo.png'
import AsyncStorage from '@react-native-async-storage/async-storage';

const SplashScreen = ({navigation}) => {
  
  const checkNavigation = async () => {
    try {
      const token = await AsyncStorage.getItem('@token');
      const onboardingCompleted = await AsyncStorage.getItem('@onboarding_completed');
      
      console.log('Token:', token);
      console.log('Onboarding completed:', onboardingCompleted);
      
      // Delay 2 detik untuk splash screen
      setTimeout(() => {
        if (token) {
          // Jika user sudah login, langsung ke Home
          navigation.replace('HomeWithTabs');
        } else if (onboardingCompleted) {
          // Jika onboarding sudah dilihat tapi belum login, ke Login
          navigation.replace('Login');
        } else {
          // Jika belum pernah lihat onboarding, tampilkan onboarding
          navigation.replace('Onboarding');
        }
      }, 2000);
      
    } catch (error) {
      console.error('Error checking navigation:', error);
      // Jika ada error, tampilkan onboarding sebagai fallback
      setTimeout(() => {
        navigation.replace('Onboarding');
      }, 2000);
    }
  };
  
  useEffect(() => {
    checkNavigation();
  }, [])
  
  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image source={Logo} style={styles.logo} />
      </View>
    </View>
  )
}

export default SplashScreen

const styles = StyleSheet.create({
  container: {
    flex: 1, 
    backgroundColor: 'white', 
    justifyContent: 'center'
  },
  logoContainer: {
    alignItems: 'center'
  },
  logo: {
    width: 300, 
    height: 300
  },
  txtDesc: {
    marginTop: 16,
    fontSize: 14,
    color: '#7F6000'
  }
})