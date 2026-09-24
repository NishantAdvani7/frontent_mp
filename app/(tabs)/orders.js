import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Package, Clock, MapPin, ShoppingBag } from 'lucide-react-native';
import Header from '../../src/components/Header';
import orderService from '../../src/services/orderService';
import authService from '../../src/services/authService';
import * as ordersDB from '../../src/services/ordersDatabase';

export default function OrdersScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check auth and load orders when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      checkAuthAndLoadOrders();
    }, [])
  );

  const checkAuthAndLoadOrders = async () => {
    try {
      const authenticated = await authService.isAuthenticated();
      setIsAuthenticated(authenticated);
      
      if (authenticated) {
        await loadOrders();
      } else {
        setLoading(false);
      }
    } catch (error) {
      setIsAuthenticated(false);
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      
      // Delete old orders from SQLite (older than 1 day)
      await ordersDB.deleteOldOrders();
      
      // First, try to load from SQLite
      let fetchedOrders = await ordersDB.getOrdersFromDB();
      
      // If SQLite is empty, load from MongoDB and save to SQLite
      if (fetchedOrders.length === 0) {
        const authenticated = await authService.isAuthenticated();
        
        if (authenticated) {
          fetchedOrders = await orderService.getMyOrders();
          
          // Save MongoDB orders to SQLite
          if (fetchedOrders.length > 0) {
            for (const order of fetchedOrders) {
              await ordersDB.saveOrderToDB(order);
            }
          }
        }
      }
      
      setOrders(fetchedOrders);
    } catch (error) {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'short' });
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  // const getStatusColor = (status) => {
  //   switch (status) {
  //     case 'pending':
  //       return '#f59e0b';
  //     case 'confirmed':
  //       return '#3b82f6';
  //     case 'processing':
  //       return '#8b5cf6';
  //     case 'completed':
  //       return '#10b981';
  //     case 'cancelled':
  //       return '#ef4444';
  //     default:
  //       return '#64748b';
  //   }
  // };

  const getStatusText = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const renderOrder = ({ item }) => (
    <TouchableOpacity
      style={styles.orderCard}
      activeOpacity={0.7}
      onPress={() => {
        // Can navigate to order details page
      }}
    >
      {/* Order Header */}
      {/* <View style={styles.orderHeader}>
        <View style={styles.orderHeaderLeft}>
          <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>
        <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
      </View> */}

      {/* Order Items */}
      <View style={styles.itemsSection}>
        <Text style={styles.itemsLabel}>Items ({item.totalItems})</Text>
        <View style={styles.itemsList}>
          {item.items.slice(0, 2).map((orderItem, index) => (
            <View key={index} style={styles.itemRow}>
              {orderItem.image && (
                <Image source={{ uri: orderItem.image }} style={styles.itemImage} />
              )}
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {orderItem.productName}
                </Text>
                <Text style={styles.itemQty}>Qty: {orderItem.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>₹{orderItem.subtotal}</Text>
            </View>
          ))}
          {item.items.length > 2 && (
            <Text style={styles.moreItems}>+{item.items.length - 2} more items</Text>
          )}
        </View>
      </View>

      {/* Order Footer */}
      <View style={styles.orderFooter}>
        <View style={styles.addressRow}>
          <MapPin size={14} color="#64748b" />
          <Text style={styles.addressText} numberOfLines={1}>
            {item.city}, {item.pincode}
          </Text>
        </View>
        <Text style={styles.totalAmount}>₹{item.totalAmount}</Text>
      </View>
    </TouchableOpacity>
  );

  // Not logged in view
  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="My Orders" showCart={false} />
        <View style={styles.emptyContainer}>
          <Package size={56} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Sign in to view orders</Text>
          <Text style={styles.emptySubtitle}>
            Please sign in to see your order history
          </Text>
          <TouchableOpacity
            style={styles.signInBtn}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.signInBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Loading view
  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="My Orders" showCart={false} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0f766e" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Empty orders view
  if (orders.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="My Orders" showCart={false} />
        <View style={styles.emptyContainer}>
          <ShoppingBag size={56} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptySubtitle}>
            Start shopping to see your orders here
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.push('/products')}
          >
            <Text style={styles.browseBtnText}>Browse Products</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Orders list view
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="My Orders" showCart={false} />
      <FlatList
        data={orders}
        keyExtractor={(item) => item.orderId}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0f766e']} />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  listContent: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  orderDate: {
    fontSize: 13,
    color: '#64748b',
  },
  itemsSection: {
    marginBottom: 12,
  },
  itemsLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  itemsList: {
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 2,
  },
  itemQty: {
    fontSize: 12,
    color: '#64748b',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  moreItems: {
    fontSize: 12,
    color: '#0f766e',
    fontWeight: '600',
    marginTop: 4,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  addressText: {
    fontSize: 13,
    color: '#64748b',
    flex: 1,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f766e',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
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
  signInBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  signInBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
  },
});
