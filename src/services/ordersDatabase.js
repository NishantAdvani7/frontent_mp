import * as SQLite from 'expo-sqlite';

let db = null;

// Initialize database
export const initOrdersDatabase = async () => {
  try {
    if (db) return; // Already initialized
    
    db = await SQLite.openDatabaseAsync('manish_plastic_orders.db');
    
    // Create orders table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        orderNumber TEXT NOT NULL,
        userName TEXT NOT NULL,
        userPhone TEXT,
        address TEXT NOT NULL,
        city TEXT NOT NULL,
        pincode TEXT NOT NULL,
        totalItems INTEGER NOT NULL,
        totalAmount REAL NOT NULL,
        status TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );
    `);
    
    // Create order_items table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        orderId TEXT NOT NULL,
        productId TEXT NOT NULL,
        productName TEXT NOT NULL,
        price REAL NOT NULL,
        quantity INTEGER NOT NULL,
        image TEXT,
        subtotal REAL NOT NULL,
        FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE
      );
    `);
    
    return true;
  } catch (error) {
    return false;
  }
};

// Save order to SQLite
export const saveOrderToDB = async (order) => {
  try {
    if (!db) await initOrdersDatabase();
    
    // Insert order
    await db.runAsync(
      `INSERT OR REPLACE INTO orders (id, orderNumber, userName, userPhone, address, city, pincode, totalItems, totalAmount, status, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.orderId,
        order.orderNumber,
        order.userName || '',
        order.userPhone || '',
        order.address || '',
        order.city || '',
        order.pincode || '',
        order.totalItems || 0,
        parseFloat(order.totalAmount) || 0,
        order.status || 'pending',
        order.createdAt || new Date().toISOString(),
      ]
    );
    
    // Insert order items
    if (order.items && order.items.length > 0) {
      for (const item of order.items) {
        await db.runAsync(
          `INSERT INTO order_items (orderId, productId, productName, price, quantity, image, subtotal)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            order.orderId,
            item.productId, // Keep as string for UUID support
            (item.productName || '').substring(0, 200),
            parseFloat(item.price) || 0,
            parseInt(item.quantity, 10) || 1,
            (item.image || '').substring(0, 500),
            parseFloat(item.subtotal) || 0,
          ]
        );
      }
    }
    
    return true;
  } catch (error) {
    return false;
  }
};

// Get all orders from SQLite
export const getOrdersFromDB = async () => {
  try {
    if (!db) await initOrdersDatabase();
    
    const orders = await db.getAllAsync(
      'SELECT * FROM orders ORDER BY createdAt DESC LIMIT 50'
    );
    
    // Get items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const items = await db.getAllAsync(
          'SELECT * FROM order_items WHERE orderId = ?',
          [order.id]
        );
        
        return {
          orderId: order.id,
          orderNumber: order.orderNumber,
          userName: order.userName,
          userPhone: order.userPhone,
          address: order.address,
          city: order.city,
          pincode: order.pincode,
          totalItems: order.totalItems,
          totalAmount: order.totalAmount,
          status: order.status,
          createdAt: order.createdAt,
          items: items,
        };
      })
    );
    
    return ordersWithItems;
  } catch (error) {
    return [];
  }
};

// Delete orders older than 1 day
export const deleteOldOrders = async () => {
  try {
    if (!db) await initOrdersDatabase();
    
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    const oneDayAgoISO = oneDayAgo.toISOString();
    
    await db.runAsync(
      'DELETE FROM orders WHERE createdAt < ?',
      [oneDayAgoISO]
    );
    
    // Order items will be deleted automatically due to CASCADE
    
    return true;
  } catch (error) {
    return false;
  }
};

// Clear all orders
export const clearOrdersDB = async () => {
  try {
    if (!db) await initOrdersDatabase();
    
    await db.runAsync('DELETE FROM order_items');
    await db.runAsync('DELETE FROM orders');
    
    return true;
  } catch (error) {
    return false;
  }
};
