import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Minus, Eye } from 'lucide-react-native';
import { addToCart, updateCartQuantity, removeFromCart, setSelectedProduct } from '../store/productsSlice';

export default function ProductCard({ product, onPress }) {
  const dispatch = useDispatch();
  
  // Get cart state from unified Redux store 
  const cart = useSelector((state) => state.product.cart);
  
  // Ensure we're comparing integers
  const productId = parseInt(product.id, 10);
  const cartItem = cart.find(item => parseInt(item.id, 10) === productId);
  const quantity = cartItem ? cartItem.quantity : 0;

  const handleAddToCart = () => {
    dispatch(addToCart(product));
  };

  const handleIncrement = () => {
    dispatch(updateCartQuantity({ id: product.id, quantity: quantity + 1 }));
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      dispatch(updateCartQuantity({ id: product.id, quantity: quantity - 1 }));
    } else {
      dispatch(removeFromCart(product.id));
    }
  };

  const handleViewItem = () => {
    dispatch(setSelectedProduct(product));
  };

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.85} onLongPress={handleViewItem}>
      <Image source={{ uri: product.image || product.image_url }} style={styles.image} resizeMode="cover" />
      <View style={styles.body}>
        <Text style={styles.category}>{product.category}</Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name || product.product_name}
        </Text>
        
        {/* Meta/Description Preview */}
        <Text style={styles.meta} numberOfLines={2}>
          {(product.meta || product.about_product || '').slice(0, 50)}
          {(product.meta || product.about_product || '').length > 50 ? '...' : ''}
        </Text>
        
        <View style={styles.footer}>
          <Text style={styles.price}>₹{product.price}</Text>
          
          {quantity === 0 ? (
            <TouchableOpacity style={styles.addBtn} onPress={handleAddToCart}>
              <Plus size={16} color="#fff" strokeWidth={2.5} />
            </TouchableOpacity>
          ) : (
            <View style={styles.quantityControls}>
              <TouchableOpacity style={styles.qtyBtn} onPress={handleDecrement}>
                <Minus size={14} color="#0f766e" strokeWidth={2.5} />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantity}</Text>
              <TouchableOpacity style={styles.qtyBtn} onPress={handleIncrement}>
                <Plus size={14} color="#0f766e" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        {/* View Item Button */}
        <TouchableOpacity style={styles.viewBtn} onPress={handleViewItem}>
          <Eye size={14} color="#0f766e" strokeWidth={2} />
          <Text style={styles.viewBtnText}>View Item</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    flex: 1,
  },
  image: {
    width: '100%',
    height: 140,
    backgroundColor: '#f1f5f9',
  },
  body: {
    padding: 12,
  },
  category: {
    fontSize: 11,
    color: '#0f766e',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 6,
    lineHeight: 18,
  },
  meta: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
    marginBottom: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  addBtn: {
    backgroundColor: '#0f766e',
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdfa',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#99f6e4',
  },
  qtyBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#0f766e',
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f0fdfa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#99f6e4',
  },
  viewBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f766e',
  },
});
