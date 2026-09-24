import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter, Stack, useFocusEffect } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Minus, Trash2, ShoppingBag, LogIn, UserPlus } from 'lucide-react-native';
import {
  updateCartQuantity,
  removeFromCart,
  clearCart,
} from '../src/store/productsSlice';
import { site } from '../src/constants/site';
import authService from '../src/services/authService';
import orderService from '../src/services/orderService';
import cartService from '../src/services/cartService';
import * as ordersDB from '../src/services/ordersDatabase';

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  
  // Use unified Redux state
  const cart = useSelector((state) => state.product.cart);
  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);

  // Check authentication status on mount and when screen comes into focus
  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Recheck auth when user returns to this screen (e.g., after login/signup)
  useFocusEffect(
    React.useCallback(() => {
      checkAuthStatus();
    }, [])
  );

  const checkAuthStatus = async () => {
    try {
      const authenticated = await authService.isAuthenticated();
      setIsAuthenticated(authenticated);
    } catch (error) {
      console.error('Auth check error:', error);
      setIsAuthenticated(false);
    }
  };

  const handleCheckout = async () => {
    setCheckingAuth(true);
    
    try {
      // Check if user is authenticated
      const authenticated = await authService.isAuthenticated();
      
      if (!authenticated) {
        // User not logged in, show auth modal
        setShowAuthModal(true);
        setCheckingAuth(false);
        return;
      }
      
      // User is logged in, proceed to place order
      await placeOrder();
    } catch (error) {
      // If there's an error checking auth, show the auth modal
      setShowAuthModal(true);
    } finally {
      setCheckingAuth(false);
    }
  };

  const placeOrder = async () => {
    try {
      // Get user data
      const userData = await authService.getUserData();
      const userAddress = await authService.getUserAddress();
      
      if (!userData) {
        Alert.alert('Error', 'Please login to place order');
        return;
      }

      // Check if user has address
      if (!userAddress || !userAddress.address || !userAddress.city || !userAddress.pincode) {
        Alert.alert(
          'Address Required',
          'Please update your delivery address from the user profile before placing order.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Show loading
      setCheckingAuth(true);

      // Prepare order data
      const orderData = {
        userName: userData.name,
        userEmail: userData.email || '',
        userPhone: userData.phone || '',
        address: userAddress.address,
        city: userAddress.city,
        pincode: userAddress.pincode,
        items: cart.map(item => ({
          id: item.id,
          name: item.name || item.product_name,
          product_name: item.name || item.product_name,
          price: item.price,
          quantity: item.quantity,
          image: item.image || item.image_url,
          image_url: item.image || item.image_url,
        })),
      };

      // Save order to MongoDB first
      const orderResponse = await orderService.createOrder(orderData);
      
      // Ensure orders database is initialized
      await ordersDB.initOrdersDatabase();
      
      // Save order to SQLite
      const orderSaved = await ordersDB.saveOrderToDB({
        orderId: orderResponse.order.orderId,
        orderNumber: orderResponse.order.orderNumber,
        userName: userData.name,
        userPhone: userData.phone || '',
        address: userAddress.address,
        city: userAddress.city,
        pincode: userAddress.pincode,
        totalItems: orderResponse.order.totalItems,
        totalAmount: orderResponse.order.totalAmount,
        status: orderResponse.order.status,
        createdAt: orderResponse.order.createdAt,
        items: cart.map(item => ({
          productId: item.id,
          productName: item.name || item.product_name,
          price: item.price,
          quantity: item.quantity,
          image: item.image || item.image_url,
          subtotal: item.price * item.quantity,
        })),
      });
      
      setCheckingAuth(false);
      
      // Clear cart from all storage (Redux + SQLite + MongoDB)
      dispatch(clearCart());
      
      // Show success message
      Alert.alert(
        '✅ Order Placed!',
        `Order #${orderResponse.order.orderNumber} has been placed successfully.\n\nTotal: ₹${totalPrice}`,
        [
          {
            text: 'View Orders',
            onPress: () => {
              // Navigate to orders tab
              router.push('/orders');
            },
          },
          {
            text: 'OK',
            style: 'default',
          },
        ]
      );
      
    } catch (error) {
      setCheckingAuth(false);
      
      // Log the actual error for debugging
      console.error('Order placement error:', error);
      
      // Show detailed error message
      let errorMsg = 'Failed to place order. Please try again.';
      
      if (error.message) {
        errorMsg = error.message;
      }
      
      // Show the full error for debugging
      Alert.alert('Order Failed', `${errorMsg}\n\nError details: ${error.toString()}`);
    }
  };

  if (cart.length === 0) {
    return (
      <>
        <Stack.Screen options={{ title: 'Your Cart' }} />
        <View style={styles.empty}>
          <ShoppingBag size={56} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySub}>Add some products to get started</Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.replace('/products')}
          >
            <Text style={styles.browseBtnText}>Browse Products</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }

  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <Image source={{ uri: item.image || item.image_url }} style={styles.thumb} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name || item.product_name}
        </Text>
        <Text style={styles.price}>₹{item.price}</Text>
        <View style={styles.qtyRow}>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() =>
              dispatch(updateCartQuantity({ id: item.id, quantity: item.quantity - 1 }))
            }
          >
            <Minus size={16} color="#0f766e" />
          </TouchableOpacity>
          <Text style={styles.qty}>{item.quantity}</Text>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() =>
              dispatch(updateCartQuantity({ id: item.id, quantity: item.quantity + 1 }))
            }
          >
            <Plus size={16} color="#0f766e" />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.right}>
        <Text style={styles.lineTotal}>₹{item.price * item.quantity}</Text>
        <TouchableOpacity
          onPress={() => dispatch(removeFromCart(item.id))}
          style={styles.trash}
        >
          <Trash2 size={18} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Your Cart' }} />
      <View style={styles.container}>
        <FlatList
          data={cart}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />

        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total ({totalItems} items)</Text>
            <Text style={styles.totalValue}>₹{totalPrice}</Text>
          </View>
          <TouchableOpacity 
            style={[styles.checkoutBtn, checkingAuth && styles.checkoutBtnDisabled]} 
            onPress={handleCheckout}
            disabled={checkingAuth}
          >
            {checkingAuth ? (
              <>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.checkoutText}>Checking...</Text>
              </>
            ) : (
              <Text style={styles.checkoutText}>Place Order</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() =>
              Alert.alert('Clear cart?', 'This will remove all items from your cart.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: () => dispatch(clearCart()) },
              ])
            }
          >
            <Text style={styles.clearText}>Clear cart</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Authentication Modal */}
      <Modal
        visible={showAuthModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowAuthModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.authModal}>
            <Text style={styles.modalTitle}>Sign in Required</Text>
            <Text style={styles.modalText}>
              Please sign in or create an account to place your order
            </Text>

            <TouchableOpacity
              style={styles.signInModalBtn}
              onPress={() => {
                setShowAuthModal(false);
                router.push('/auth/login');
              }}
            >
              <LogIn size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.signInModalBtnText}>Sign In</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signUpModalBtn}
              onPress={() => {
                setShowAuthModal(false);
                router.push('/auth/signup');
              }}
            >
              <UserPlus size={20} color="#0f766e" strokeWidth={2} />
              <Text style={styles.signUpModalBtnText}>Create Account</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => setShowAuthModal(false)}
            >
              <Text style={styles.cancelModalBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  list: {
    padding: 16,
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  price: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0f766e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: {
    fontSize: 15,
    fontWeight: '700',
    minWidth: 20,
    textAlign: 'center',
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  trash: {
    padding: 4,
  },
  footer: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
  },
  checkoutBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  checkoutBtnDisabled: {
    opacity: 0.7,
  },
  checkoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  clearBtn: {
    alignItems: 'center',
    marginTop: 12,
    padding: 8,
  },
  clearText: {
    color: '#ef4444',
    fontWeight: '600',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 16,
  },
  emptySub: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 6,
    marginBottom: 24,
  },
  browseBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  browseBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  authModal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 15,
    color: '#64748b',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 28,
  },
  signInModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#0f766e',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  signInModalBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  signUpModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#f0fdfa',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0f766e',
    marginBottom: 12,
  },
  signUpModalBtnText: {
    color: '#0f766e',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cancelModalBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelModalBtnText: {
    color: '#94a3b8',
    fontSize: 15,
    fontWeight: '600',
  },
});
