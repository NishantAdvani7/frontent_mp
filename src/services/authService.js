import AsyncStorage from '@react-native-async-storage/async-storage';
import API_URL from '../config/api';

const AUTH_TOKEN_KEY = '@auth_token';
const USER_DATA_KEY = '@user_data';
const USER_ADDRESS_KEY = '@user_address';

// Timeout helper
const fetchWithTimeout = (url, options = {}, timeout = 10000) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout - Server not responding')), timeout)
    ),
  ]);
};

class AuthService {
  // Sign up new user
  async signup(userData) {
    try {
      const response = await fetchWithTimeout(`${API_URL}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      }, 15000); // 15 second timeout for signup

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Signup failed');
      }

      // Store token and user data
      try {
        await AsyncStorage.setItem(AUTH_TOKEN_KEY, data.token);
        await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(data.user));
        
        // Store address data separately for easy access
        const addressData = {
          address: userData.address,
          city: userData.city,
          pincode: userData.pincode,
        };
        await AsyncStorage.setItem(USER_ADDRESS_KEY, JSON.stringify(addressData));
      } catch (storageError) {
        // Continue even if storage fails - user is still signed up on backend
        throw new Error('Account created but failed to save login session. Please restart the app and login.');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // Login user
  async login(email, password) {
    try {
      const response = await fetchWithTimeout(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      }, 10000); // 10 second timeout for login

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Store token and user data
      try {
        await AsyncStorage.setItem(AUTH_TOKEN_KEY, data.token);
        await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(data.user));
        
        // Store address if available
        if (data.address) {
          await AsyncStorage.setItem(USER_ADDRESS_KEY, JSON.stringify(data.address));
        }
      } catch (storageError) {
        // Continue even if storage fails - user can still use the session
        throw new Error('Login successful but failed to save session. Please restart the app and try again.');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // Logout user
  async logout() {
    try {
      // Note: Cart sync to MongoDB is handled by Redux actions
      // Just clear auth tokens
      await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
      await AsyncStorage.removeItem(USER_DATA_KEY);
      await AsyncStorage.removeItem(USER_ADDRESS_KEY);
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Get stored token
  async getToken() {
    try {
      return await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    } catch (error) {
      return null;
    }
  }

  // Get stored user data
  async getUserData() {
    try {
      const userData = await AsyncStorage.getItem(USER_DATA_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      return null;
    }
  }

  // Get stored user address
  async getUserAddress() {
    try {
      const addressData = await AsyncStorage.getItem(USER_ADDRESS_KEY);
      return addressData ? JSON.parse(addressData) : null;
    } catch (error) {
      return null;
    }
  }

  // Check if user is authenticated
  async isAuthenticated() {
    try {
      const token = await this.getToken();
      return !!token;
    } catch (error) {
      return false;
    }
  }

  // Get current user with addresses from API
  async getCurrentUser() {
    try {
      const token = await this.getToken();

      if (!token) {
        throw new Error('No token found');
      }

      const response = await fetchWithTimeout(`${API_URL}/auth/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }, 10000);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get user data');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // Update user address
  async updateAddress(addressData) {
    try {
      const token = await this.getToken();

      if (!token) {
        throw new Error('No token found. Please login first.');
      }

      const response = await fetchWithTimeout(`${API_URL}/auth/address`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(addressData),
      }, 10000);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update address');
      }

      // Update AsyncStorage with new address
      await AsyncStorage.setItem(USER_ADDRESS_KEY, JSON.stringify(data.address));

      return data;
    } catch (error) {
      throw error;
    }
  }
}

export default new AuthService();
