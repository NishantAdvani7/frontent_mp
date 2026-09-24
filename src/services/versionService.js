import API_URL from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const VERSION_STORAGE_KEY = '@app_version';

class VersionService {
  // Check if app needs update
  async checkForUpdate(currentVersion) {
    try {
      const response = await fetch(`${API_URL}/version/check`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          versionOld: currentVersion,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to check version');
      }

      return {
        needsUpdate: data.needsUpdate,
        versionOld: data.versionOld,
        versionNew: data.versionNew,
        message: data.message,
      };
    } catch (error) {
      throw error;
    }
  }

  // Get current app version from storage
  async getCurrentVersion() {
    try {
      const version = await AsyncStorage.getItem(VERSION_STORAGE_KEY);
      return version || '1.0.0'; // Default version if not set
    } catch (error) {
      return '1.0.0';
    }
  }

  // Set current app version in storage
  async setCurrentVersion(version) {
    try {
      await AsyncStorage.setItem(VERSION_STORAGE_KEY, version);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get latest version info from server
  async getLatestVersion() {
    try {
      const response = await fetch(`${API_URL}/version/info`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get version info');
      }

      return data.versionNew;
    } catch (error) {
      throw error;
    }
  }
}

export default new VersionService();
