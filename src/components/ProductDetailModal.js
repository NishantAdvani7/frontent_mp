import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { X, Plus, Minus } from 'lucide-react-native';
import {
  clearSelectedProduct,
  addToCart,
  updateCartQuantity,
  removeFromCart,
} from '../store/productsSlice';

const { width, height } = Dimensions.get('window');

export default function ProductDetailModal() {
  const selectedProduct = useSelector((state) => state.product.selectedProduct);
  const cart = useSelector((state) => state.product.cart);
  const dispatch = useDispatch();
  const [imageLoaded, setImageLoaded] = useState(false);

  if (!selectedProduct) return null;

  const cartItem = cart.find((item) => item.id === selectedProduct.id);
  const quantity = cartItem ? cartItem.quantity : 0;

  const handleClose = () => {
    dispatch(clearSelectedProduct());
    setImageLoaded(false);
  };

  const handleAddToCart = () => {
    dispatch(addToCart(selectedProduct));
  };

  const handleIncrement = () => {
    if (quantity > 0) {
      dispatch(updateCartQuantity({ id: selectedProduct.id, quantity: quantity + 1 }));
    } else {
      dispatch(addToCart(selectedProduct));
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      dispatch(updateCartQuantity({ id: selectedProduct.id, quantity: quantity - 1 }));
    } else {
      dispatch(removeFromCart(selectedProduct.id));
    }
  };

  return (
    <Modal
      visible={true}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <StatusBar backgroundColor="rgba(0, 0, 0, 0.7)" barStyle="light-content" />
      
      {/* Backdrop */}
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={handleClose}
      >
        {/* Modal Content */}
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <X size={24} color="#666" strokeWidth={2} />
          </TouchableOpacity>

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Image Section */}
            <View style={styles.imageSection}>
              {/* Skeleton Loader */}
              {!imageLoaded && (
                <View style={styles.skeletonLoader}>
                  <ActivityIndicator size="large" color="#0f766e" />
                  <Text style={styles.loadingText}>Loading...</Text>
                </View>
              )}

              <Image
                source={{ uri: selectedProduct.image || selectedProduct.image_url }}
                style={[styles.productImage, { opacity: imageLoaded ? 1 : 0 }]}
                resizeMode="contain"
                onLoad={() => setImageLoaded(true)}
              />
            </View>

            {/* Content Section */}
            <View style={styles.contentSection}>
              {/* Product Name */}
              <Text style={styles.productName}>
                {selectedProduct.name || selectedProduct.product_name}
              </Text>

              {/* Price */}
              <Text style={styles.price}>₹{selectedProduct.price}</Text>

              {/* Divider */}
              <View style={styles.divider} />

              {/* Description */}
              <View style={styles.descriptionSection}>
                <Text style={styles.descriptionTitle}>Product Description</Text>
                <Text style={styles.descriptionText}>
                  {selectedProduct.meta ||
                    selectedProduct.about_product ||
                    'No description available'}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Bottom Action Section */}
          <View style={styles.actionSection}>
            {quantity === 0 ? (
              <TouchableOpacity
                style={styles.addToCartButton}
                onPress={handleAddToCart}
                activeOpacity={0.8}
              >
                <Text style={styles.addToCartButtonText}>Add to Cart</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.quantitySection}>
                <View style={styles.quantityControls}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={handleDecrement}
                    activeOpacity={0.7}
                  >
                    <Minus size={20} color="#0f766e" strokeWidth={3} />
                  </TouchableOpacity>

                  <Text style={styles.quantityText}>{quantity}</Text>

                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={handleIncrement}
                    activeOpacity={0.7}
                  >
                    <Plus size={20} color="#0f766e" strokeWidth={3} />
                  </TouchableOpacity>
                </View>

                <View style={styles.inCartBadge}>
                  <Text style={styles.inCartText}>In Cart</Text>
                </View>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: width * 0.92,
    maxWidth: 500,
    maxHeight: height * 0.85,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  imageSection: {
    width: '100%',
    height: 280,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  skeletonLoader: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  contentSection: {
    padding: 20,
  },
  productName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
    lineHeight: 30,
    paddingRight: 30,
  },
  price: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f766e',
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e5e5',
    marginVertical: 16,
  },
  descriptionSection: {
    marginBottom: 10,
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 10,
  },
  descriptionText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#64748b',
  },
  actionSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    padding: 16,
    backgroundColor: '#fff',
  },
  addToCartButton: {
    width: '100%',
    paddingVertical: 16,
    backgroundColor: '#0f766e',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addToCartButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  quantitySection: {
    flexDirection: 'column',
    gap: 12,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0fdfa',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0f766e',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  quantityButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f766e',
    minWidth: 40,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  inCartBadge: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  inCartText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f766e',
    letterSpacing: 0.5,
  },
});
