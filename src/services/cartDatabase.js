import * as SQLite from 'expo-sqlite';

let db = null;

// Initialize database
export const initDatabase = async () => {
  try {
    db = await SQLite.openDatabaseAsync('cart.db');
    
    // Create cart table if not exists
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS cart (
        id INTEGER PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        image TEXT,
        quantity INTEGER NOT NULL DEFAULT 1
      );
    `);
    
    console.log('✅ Cart database initialized');
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
};

// Get all cart items
export const getCartItems = async () => {
  try {
    if (!db) await initDatabase();
    
    const result = await db.getAllAsync('SELECT * FROM cart');
    
    // Normalize the data to match product format
    const normalizedItems = (result || []).map(item => ({
      id: item.id,
      name: item.name,
      product_name: item.name, // Also add product_name for compatibility
      price: item.price,
      image: item.image,
      image_url: item.image, // Also add image_url for compatibility
      quantity: item.quantity,
    }));
    
    console.log('📦 Loaded cart from SQLite:', normalizedItems.length, 'items');
    return normalizedItems;
  } catch (error) {
    console.error('Get cart items error:', error);
    return [];
  }
};

// Add item to cart or update quantity if exists
export const addToCartDB = async (item) => {
  try {
    if (!db) await initDatabase();
    
    // Validate item
    if (!item || !item.id) {
      console.error('Invalid item: missing id', item);
      return false;
    }
    
    // Ensure id is an integer
    const itemId = parseInt(item.id, 10);
    
    if (isNaN(itemId)) {
      console.error('Invalid item ID:', item.id);
      return false;
    }
    
    // Check if item already exists
    const existing = await db.getFirstAsync(
      'SELECT * FROM cart WHERE id = ?',
      [itemId]
    );
    
    if (existing) {
      // Update quantity
      await db.runAsync(
        'UPDATE cart SET quantity = quantity + 1 WHERE id = ?',
        [itemId]
      );
    } else {
      // Insert new item - ensure all values are correct types and not null
      const name = (item.name || item.product_name || 'Unknown').substring(0, 200);
      const price = parseFloat(item.price) || 0;
      const image = (item.image || item.image_url || '').substring(0, 500);
      
      await db.runAsync(
        'INSERT INTO cart (id, name, price, image, quantity) VALUES (?, ?, ?, ?, ?)',
        [itemId, name, price, image, 1]
      );
    }
    
    console.log('✅ Item added to cart DB:', itemId);
    return true;
  } catch (error) {
    console.error('Add to cart DB error:', error);
    // Don't throw - just log and return false to prevent app crash
    return false;
  }
};

// Update cart item quantity
export const updateCartQuantityDB = async (id, quantity) => {
  try {
    if (!db) await initDatabase();
    
    // Ensure correct types
    const itemId = parseInt(id, 10);
    const qty = parseInt(quantity, 10);
    
    if (isNaN(itemId) || isNaN(qty)) {
      console.error('Invalid id or quantity:', id, quantity);
      return false;
    }
    
    if (qty <= 0) {
      // Remove item if quantity is 0 or less
      await db.runAsync('DELETE FROM cart WHERE id = ?', [itemId]);
    } else {
      await db.runAsync(
        'UPDATE cart SET quantity = ? WHERE id = ?',
        [qty, itemId]
      );
    }
    
    return true;
  } catch (error) {
    console.error('Update cart quantity DB error:', error);
    return false;
  }
};

// Remove item from cart
export const removeFromCartDB = async (id) => {
  try {
    if (!db) await initDatabase();
    
    // Ensure id is integer
    const itemId = parseInt(id, 10);
    
    if (isNaN(itemId)) {
      console.error('Invalid id:', id);
      return false;
    }
    
    await db.runAsync('DELETE FROM cart WHERE id = ?', [itemId]);
    return true;
  } catch (error) {
    console.error('Remove from cart DB error:', error);
    return false;
  }
};

// Clear all cart items
export const clearCartDB = async () => {
  try {
    if (!db) await initDatabase();
    
    await db.runAsync('DELETE FROM cart');
    return true;
  } catch (error) {
    console.error('Clear cart DB error:', error);
    return false;
  }
};

export default {
  initDatabase,
  getCartItems,
  addToCartDB,
  updateCartQuantityDB,
  removeFromCartDB,
  clearCartDB,
};
