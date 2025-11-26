/* eslint-disable prettier/prettier */
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('@theme');
      if (savedTheme !== null) {
        setIsDarkMode(savedTheme === 'dark');
      }
    } catch (error) {
      console.log('Error loading theme:', error);
    }
  };

  const toggleTheme = async () => {
    try {
      const newTheme = !isDarkMode;
      setIsDarkMode(newTheme);
      await AsyncStorage.setItem('@theme', newTheme ? 'dark' : 'light');
    } catch (error) {
      console.log('Error saving theme:', error);
    }
  };

  const theme = {
    isDarkMode,
    colors: {
      // Background colors
      background: isDarkMode ? '#121212' : '#F8F9FA',
      surface: isDarkMode ? '#1E1E1E' : '#FFFFFF',
      card: isDarkMode ? '#2C2C2C' : '#FFFFFF',
      
      // Text colors
      text: isDarkMode ? '#FFFFFF' : '#000000',
      textSecondary: isDarkMode ? '#B3B3B3' : '#666666',
      textTertiary: isDarkMode ? '#808080' : '#999999',
      
      // Primary colors
      primary: '#FF8C42',
      primaryLight: '#FFF5E6',
      primaryDark: '#E67A2E',
      
      // UI colors
      border: isDarkMode ? '#3A3A3A' : '#E0E0E0',
      input: isDarkMode ? '#2C2C2C' : '#F5F5F5',
      placeholder: isDarkMode ? '#666666' : '#C7C7C7',
      
      // Status colors
      success: '#5EC898',
      error: '#FF4444',
      warning: '#FFA726',
      
      // Modal
      modalOverlay: 'rgba(0, 0, 0, 0.7)',
      
      // Shadow (for dark mode, we use lighter shadow)
      shadowColor: isDarkMode ? '#000' : '#000',
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};