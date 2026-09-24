import API_URL from '../config/api';
import authService from './authService';

class CartService {
  // Sync cart to MongoDB
  async syncCartToMongoDB(cartItems) {
    try {
      const token = await authService.getToken();
      
      if (!token) {
        return false;
      }

      const response = await fetch(`${API_URL}/cart/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: cartItems }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to sync cart');
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  // Get cart from MongoDB
  async getCartFromMongoDB() {
    try {
      const token = await authService.getToken();
      
      if (!token) {
        return [];
      }

      const response = await fetch(`${API_URL}/cart`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get cart');
      }
      
      // Convert MongoDB format to app format
      return data.cart.map(item => ({
        id: item.productId,
        name: item.name,
        product_name: item.name,
        price: item.price,
        image: item.image,
        image_url: item.image,
        quantity: item.quantity,
      }));
    } catch (error) {
      return [];
    }
  }

  // Clear cart in MongoDB
  async clearCartInMongoDB() {
    try {
      const token = await authService.getToken();
      
      if (!token) {
        return false;
      }

      const response = await fetch(`${API_URL}/cart/clear`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to clear cart');
      }

      return true;
    } catch (error) {
      return false;
    }
  }
}

export default new CartService();
