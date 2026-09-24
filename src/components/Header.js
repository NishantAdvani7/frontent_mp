import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useRouter, useFocusEffect } from 'expo-router';
import { ShoppingCart, User, LogOut, MapPin, X, Edit2, Navigation, Package } from 'lucide-react-native';
import * as Location from 'expo-location';
import { site } from '../constants/site';
import authService from '../services/authService';
import cartService from '../services/cartService';
import { clearCartOnLogout } from '../store/productsSlice';

export default function Header({ title, showCart = true }) {
  const router = useRouter();
  const dispatch = useDispatch();
  
  // Updated to use unified Redux state
  const cart = useSelector((state) => state.product.cart);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userData, setUserData] = useState(null);
  const [userAddress, setUserAddress] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // Edit form states
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPincode, setEditPincode] = useState('');
  const [gettingLocation, setGettingLocation] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Check auth status when component mounts or when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      checkAuthAndAddress();
    }, [])
  );

  const checkAuthAndAddress = async () => {
    try {
      const authenticated = await authService.isAuthenticated();
      setIsAuthenticated(authenticated);

      if (authenticated) {
        const user = await authService.getUserData();
        const address = await authService.getUserAddress();
        setUserData(user);
        setUserAddress(address);
      } else {
        setUserData(null);
        setUserAddress(null);
      }
    } catch (error) {
      console.error('Header auth check error:', error);
      setIsAuthenticated(false);
      setUserData(null);
      setUserAddress(null);
    }
  };

  const handleLogout = () => {
    setShowUserModal(false);
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // 1. Sync current cart to MongoDB before logout (save to cloud)
              if (cart.length > 0) {
                await cartService.syncCartToMongoDB(cart);
              }
              
              // 2. Clear cart from Redux and SQLite only (MongoDB preserved)
              dispatch(clearCartOnLogout());
              
              // 3. Clear orders from SQLite
              const ordersDB = require('../../src/services/ordersDatabase');
              await ordersDB.clearOrdersDB();
              
              // 4. Logout (clears AsyncStorage tokens)
              await authService.logout();
              
              // 5. Clear local state
              setIsAuthenticated(false);
              setUserData(null);
              setUserAddress(null);
              
              Alert.alert('Success', 'You have been logged out. Your cart is saved to your account.');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout.');
            }
          },
        },
      ]
    );
  };

  const handleUserIconPress = () => {
    if (isAuthenticated) {
      setShowUserModal(true);
    } else {
      router.push('/auth/login');
    }
  };

  const handleEditLocation = () => {
    // Pre-fill form with existing data
    if (userAddress) {
      setEditAddress(userAddress.address || '');
      setEditCity(userAddress.city || '');
      setEditPincode(userAddress.pincode || '');
    } else {
      setEditAddress('');
      setEditCity('');
      setEditPincode('');
    }
    setShowUserModal(false);
    setShowEditModal(true);
  };

  const handleGetCurrentLocation = async () => {
    try {
      setGettingLocation(true);
      
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please enable location permissions.');
        setGettingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;

      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (reverseGeocode && reverseGeocode.length > 0) {
        const addressData = reverseGeocode[0];
        
        const fullAddress = [
          addressData.name,
          addressData.street,
          addressData.district,
        ]
          .filter(Boolean)
          .join(', ');

        setEditAddress(fullAddress || '');
        setEditCity(addressData.city || addressData.district || '');
        setEditPincode(addressData.postalCode || '');

        Alert.alert('Location Detected', 'Your location has been filled. You can edit if needed.');
      }

      setGettingLocation(false);
    } catch (error) {
      setGettingLocation(false);
      Alert.alert('Location Error', 'Failed to get your location. Please enter manually.');
    }
  };

  const handleUpdateAddress = async () => {
    // Validation
    if (!editAddress || !editCity || !editPincode) {
      Alert.alert('Missing Fields', 'Please fill in all address fields.');
      return;
    }

    if (editPincode.length !== 6) {
      Alert.alert('Invalid Pincode', 'Please enter a valid 6-digit pincode.');
      return;
    }

    try {
      setUpdating(true);

      const addressData = {
        address: editAddress,
        city: editCity,
        pincode: editPincode,
      };

      await authService.updateAddress(addressData);
      
      // Refresh address from AsyncStorage
      const updatedAddress = await authService.getUserAddress();
      setUserAddress(updatedAddress);
      
      setUpdating(false);
      setShowEditModal(false);
      
      Alert.alert('✅ Success', 'Your delivery address has been updated!');
    } catch (error) {
      setUpdating(false);
      Alert.alert('Error', error.message || 'Failed to update address. Please try again.');
    }
  };

  return (
    <>
      {/* Main Header */}
      <View style={styles.header}>
        <View style={styles.leftSection}>
          <View style={styles.logoIcon}>
            <Package size={16} color="#fff" strokeWidth={2.5} />
          </View>
          <Text style={styles.title}>{title || site.name}</Text>
        </View>

        <View style={styles.rightSection}>
          {/* Cart Button */}
          {showCart && (
            <TouchableOpacity
              style={styles.cartBtn}
              onPress={() => router.push('/cart')}
            >
              <ShoppingCart size={22} color="#0f766e" strokeWidth={2} />
              {cartCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}

          {/* User Icon - Always visible */}
          <TouchableOpacity
            style={[styles.userBtn, isAuthenticated && styles.userBtnActive]}
            onPress={handleUserIconPress}
            activeOpacity={0.7}
          >
            <User 
              size={22} 
              color={isAuthenticated ? '#0f766e' : '#64748b'} 
              strokeWidth={2} 
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* User Modal */}
      <Modal
        visible={showUserModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowUserModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalBackdrop} 
          activeOpacity={1}
          onPress={() => setShowUserModal(false)}
        >
          <View style={styles.userModal}>
            {/* Close Button */}
            <TouchableOpacity 
              style={styles.closeBtn}
              onPress={() => setShowUserModal(false)}
            >
              <X size={20} color="#64748b" strokeWidth={2} />
            </TouchableOpacity>

            {/* User Info */}
            <View style={styles.userIconCircle}>
              <User size={32} color="#0f766e" strokeWidth={2.5} />
            </View>
            
            {userData && (
              <Text style={styles.modalUserName}>{userData.name}</Text>
            )}

            {/* Address Section */}
            <View style={styles.addressSection}>
              <View style={styles.addressHeader}>
                <MapPin size={16} color="#64748b" strokeWidth={2} />
                <Text style={styles.addressLabel}>Delivery Address</Text>
              </View>
              {userAddress ? (
                <>
                  <Text style={styles.addressText}>{userAddress.address}</Text>
                  <Text style={styles.addressCity}>
                    {userAddress.city}, {userAddress.pincode}
                  </Text>
                </>
              ) : (
                <Text style={styles.emptyText}>Empty</Text>
              )}
              
              {/* Update Location Button */}
              <TouchableOpacity 
                style={styles.updateLocationBtn}
                onPress={handleEditLocation}
                activeOpacity={0.7}
              >
                <Edit2 size={16} color="#0f766e" strokeWidth={2} />
                <Text style={styles.updateLocationText}>Update Location</Text>
              </TouchableOpacity>
            </View>

            {/* Logout Button */}
            <TouchableOpacity 
              style={styles.logoutModalBtn} 
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <LogOut size={18} color="#ef4444" strokeWidth={2} />
              <Text style={styles.logoutModalText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Edit Location Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.editModalBackdrop}>
          <View style={styles.editModal}>
            {/* Header */}
            <View style={styles.editModalHeader}>
              <Text style={styles.editModalTitle}>Update Location</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <X size={24} color="#64748b" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {/* Get Current Location Button */}
            <TouchableOpacity
              style={styles.detectLocationBtn}
              onPress={handleGetCurrentLocation}
              disabled={gettingLocation}
              activeOpacity={0.7}
            >
              {gettingLocation ? (
                <>
                  <ActivityIndicator size="small" color="#0f766e" />
                  <Text style={styles.detectLocationText}>Detecting...</Text>
                </>
              ) : (
                <>
                  <Navigation size={18} color="#0f766e" strokeWidth={2} />
                  <Text style={styles.detectLocationText}>Use Current Location</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.orText}>OR ENTER MANUALLY</Text>

            {/* Address Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Address *</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="House no., Street, Area"
                placeholderTextColor="#94a3b8"
                value={editAddress}
                onChangeText={setEditAddress}
                multiline
                numberOfLines={2}
              />
            </View>

            {/* City and Pincode */}
            <View style={styles.inputRow}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.inputLabel}>City *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="City"
                  placeholderTextColor="#94a3b8"
                  value={editCity}
                  onChangeText={setEditCity}
                />
              </View>

              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.inputLabel}>Pincode *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Pincode"
                  placeholderTextColor="#94a3b8"
                  value={editPincode}
                  onChangeText={setEditPincode}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
            </View>

            {/* Update Button */}
            <TouchableOpacity
              style={[styles.updateBtn, updating && styles.updateBtnDisabled]}
              onPress={handleUpdateAddress}
              disabled={updating}
              activeOpacity={0.7}
            >
              {updating ? (
                <>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={styles.updateBtnText}>Updating...</Text>
                </>
              ) : (
                <Text style={styles.updateBtnText}>Update Address</Text>
              )}
            </TouchableOpacity>

            {/* Cancel Button */}
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowEditModal(false)}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#0f766e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cartBtn: {
    position: 'relative',
    padding: 8,
  },
  userBtn: {
    padding: 8,
    borderRadius: 20,
  },
  userBtnActive: {
    backgroundColor: '#f0fdfa',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 16,
  },
  userModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
    zIndex: 1,
  },
  userIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f0fdfa',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalUserName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 20,
  },
  addressSection: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  addressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  addressText: {
    fontSize: 14,
    color: '#0f172a',
    lineHeight: 20,
    marginBottom: 4,
  },
  addressCity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  updateLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
    backgroundColor: '#f0fdfa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#99f6e4',
  },
  updateLocationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f766e',
  },
  logoutModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  logoutModalText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ef4444',
  },
  // Edit Location Modal Styles
  editModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  editModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  editModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  detectLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#f0fdfa',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0f766e',
    marginBottom: 16,
  },
  detectLocationText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f766e',
  },
  orText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0f172a',
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  updateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0f766e',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  updateBtnDisabled: {
    opacity: 0.7,
  },
  updateBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
});
