/* eslint-disable prettier/prettier */
import axios from 'axios';
import { API_URL } from '../context/APIUrl';

/**
 * Upload single photo menggunakan FormData
 * @param {Object} imageAsset - Image asset dari react-native-image-picker
 * @returns {Promise<string>} - Public URL dari foto yang diupload
 */
export const uploadPhoto = async (imageAsset) => {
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

/**
 * Upload multiple photos sekaligus
 * @param {Array<Object>} imageAssets - Array of image assets
 * @returns {Promise<Array<string>>} - Array of public URLs
 */
export const uploadMultiplePhotos = async (imageAssets) => {
  try {
    const formData = new FormData();
    
    imageAssets.forEach((asset, index) => {
      formData.append('photos', {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `photo-${Date.now()}-${index}.jpg`,
      });
    });

    const response = await axios.post(
      `${API_URL}/api/upload/photos/multiple`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    if (response.data && response.data.success) {
      return response.data.data.map(item => item.url);
    }

    throw new Error('Upload gagal');
  } catch (error) {
    console.error('Error uploading photos:', error);
    throw error;
  }
};

/**
 * Upload photo dari base64 string
 * @param {string} base64String - Base64 encoded image
 * @param {string} fileName - Optional custom filename
 * @returns {Promise<string>} - Public URL dari foto yang diupload
 */
export const uploadPhotoBase64 = async (base64String, fileName = null) => {
  try {
    const response = await axios.post(`${API_URL}/api/upload/photo/base64`, {
      base64: base64String,
      fileName: fileName || `photo-${Date.now()}.jpg`,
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

/**
 * Delete photo from storage
 * @param {string} photoPath - Path of the photo in storage
 * @returns {Promise<boolean>}
 */
export const deletePhoto = async (photoPath) => {
  try {
    const response = await axios.delete(`${API_URL}/api/upload/photo`, {
      data: { path: photoPath }
    });

    return response.data && response.data.success;
  } catch (error) {
    console.error('Error deleting photo:', error);
    throw error;
  }
};

/**
 * Compress image before upload (optional)
 * Menggunakan react-native-image-resizer jika diperlukan
 */
export const compressImage = async (imageUri) => {
  // TODO: Implement dengan react-native-image-resizer jika perlu
  // import ImageResizer from 'react-native-image-resizer';
  
  // const resized = await ImageResizer.createResizedImage(
  //   imageUri,
  //   1024, // max width
  //   1024, // max height
  //   'JPEG',
  //   80, // quality
  // );
  
  // return resized;
  
  return imageUri; // Return as-is for now
};