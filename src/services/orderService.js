import API_URL from '../config/api';
import authService from './authService';

class OrderService {
  // Create new order
  async createOrder(orderData) {
    try {
      const token = await authService.getToken();
      
      const headers = {
        'Content-Type': 'application/json',
      };
      
      // Add token if user is logged in
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(`${API_URL}/order/create`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(orderData),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Try to get response body
      const responseText = await response.text();

      // Check if response is ok first
      if (!response.ok) {
        let data;
        try {
          data = JSON.parse(responseText);
        } catch (e) {
          throw new Error(`Server error: ${response.status} - ${responseText}`);
        }
        throw new Error(data.message || data.error || `Server error: ${response.status}`);
      }

      // Parse successful response
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        throw new Error('Invalid response from server');
      }
      
      return data;
      
    } catch (error) {
      // Abort/Timeout errors
      if (error.name === 'AbortError') {
        throw new Error('Request timeout. Please check your connection and try again.');
      }
      
      // Network errors
      if (error.message.includes('Network request failed') || 
          error.message.includes('Failed to fetch')) {
        throw new Error('Cannot connect to server. Please check your internet connection.');
      }
      
      // Server errors
      if (error.message.includes('Server error')) {
        throw error; // Pass through with original message
      }
      
      // Other errors - pass through
      throw error;
    }
  }

  // Get user's orders (requires authentication)
  async getMyOrders() {
    try {
      const token = await authService.getToken();
      
      if (!token) {
        throw new Error('Please login to view your orders');
      }

      const response = await fetch(`${API_URL}/order/my-orders`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch orders');
      }

      return data.orders;
    } catch (error) {
      throw error;
    }
  }

  // Get single order by ID
  async getOrderById(orderId) {
    try {
      const token = await authService.getToken();
      
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_URL}/order/${orderId}`, {
        method: 'GET',
        headers: headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch order');
      }

      return data.order;
    } catch (error) {
      throw error;
    }
  }

  // Mark order as sent via WhatsApp
  async markWhatsAppSent(orderId) {
    try {
      const response = await fetch(`${API_URL}/order/${orderId}/whatsapp-sent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update order');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }
}

export default new OrderService();
