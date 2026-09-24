import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
// Update this import path to match your project structure
// Option 1: If you have ../supbaseconn/supbase_conn
// import { supabase } from "../supbaseconn/supbase_conn";
// Option 2: Current path
import { supabase } from "../lib/supabase";
import * as cartDB from '../services/cartDatabase';
import cartService from '../services/cartService';

// Sample fallback products (used when Supabase is not configured)
const SAMPLE_PRODUCTS = [
  {
    id: 1,
    product_name: 'Plastic Storage Boxes (Set of 3)',
    price: 299,
    image_url: 'https://picsum.photos/seed/box1/400/400',
    category_id: 1,
    about_product: 'Durable multi-size storage boxes with lids.',
  },
  {
    id: 2,
    product_name: 'Kitchen Organizer Rack',
    price: 449,
    image_url: 'https://picsum.photos/seed/rack1/400/400',
    category_id: 2,
    about_product: 'Space-saving plastic rack for utensils and spices.',
  },
  {
    id: 3,
    product_name: 'Water Bottle 1L (Pack of 6)',
    price: 199,
    image_url: 'https://picsum.photos/seed/bottle1/400/400',
    category_id: 3,
    about_product: 'BPA-free reusable water bottles.',
  },
  {
    id: 4,
    product_name: 'Bathroom Bucket & Mug Set',
    price: 349,
    image_url: 'https://picsum.photos/seed/bucket1/400/400',
    category_id: 4,
    about_product: 'Heavy-duty plastic bucket with matching mug.',
  },
  {
    id: 5,
    product_name: 'Clothes Hanger (Pack of 12)',
    price: 149,
    image_url: 'https://picsum.photos/seed/hanger1/400/400',
    category_id: 5,
    about_product: 'Strong plastic hangers for shirts and trousers.',
  },
  {
    id: 6,
    product_name: 'Dustbin with Lid 20L',
    price: 279,
    image_url: 'https://picsum.photos/seed/bin1/400/400',
    category_id: 5,
    about_product: 'Pedal dustbin with removable inner bucket.',
  },
];

const SAMPLE_CATEGORIES = [
  { id: 1, label: 'storage', title: 'Storage', plural: 'Storage Items' },
  { id: 2, label: 'kitchen', title: 'Kitchen', plural: 'Kitchen Items' },
  { id: 3, label: 'bottles', title: 'Bottles', plural: 'Bottles & Containers' },
  { id: 4, label: 'bathroom', title: 'Bathroom', plural: 'Bathroom Items' },
  { id: 5, label: 'home', title: 'Home', plural: 'Home Items' },
];

// Async thunk to load cart from SQLite on app start
// If SQLite is empty and user is logged in, load from MongoDB
export const loadCartFromDB = createAsyncThunk(
  'product/loadCartFromDB',
  async () => {
    try {
      // First, try to load from SQLite
      let cartItems = await cartDB.getCartItems();
      
      // If SQLite is empty, check if user is logged in and load from MongoDB
      if (cartItems.length === 0) {
        const authService = require('../services/authService').default;
        const isAuthenticated = await authService.isAuthenticated();
        
        if (isAuthenticated) {
          cartItems = await cartService.getCartFromMongoDB();
          
          // Save MongoDB cart to SQLite
          if (cartItems.length > 0) {
            for (const item of cartItems) {
              await cartDB.addToCartDB(item);
            }
          }
        }
      }
      
      return cartItems;
    } catch (error) {
      return [];
    }
  }
);

// Async thunk for fetching products with pagination
export const productData = createAsyncThunk(
  "product/data",
  async (page = 1, { getState, rejectWithValue }) => {
    try {
      const productsPerPage = 20;
      const from = (page - 1) * productsPerPage;
      const to = from + productsPerPage - 1;

      // Fetch products with pagination
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .range(from, to);

      if (error) {
        throw error;
      }

      // Fetch categories only on first page load
      let categories = [];
      const currentCategories = getState().product.categories;
      
      if (page === 1 && currentCategories.length === 0) {
        const { data: categoriesData, error: categoriesError } = await supabase
          .from("categories")
          .select("*");

        if (categoriesError) {
          // Failed to fetch categories
        } else {
          categories = categoriesData || [];
        }
      }

      // Generate public URLs for images
      const productsWithImages = data?.map((product) => {
        const { data: imageData } = supabase.storage
          .from("images")
          .getPublicUrl(product.image_name);

        return {
          ...product,
          image_url: imageData.publicUrl,
        };
      }) || [];

      // If no products found, use sample data on first page
      if (productsWithImages.length === 0 && page === 1) {
        return {
          products: SAMPLE_PRODUCTS,
          categories: SAMPLE_CATEGORIES,
          page,
          hasMore: false,
        };
      }

      return {
        products: productsWithImages,
        categories,
        page,
        hasMore: data?.length === productsPerPage,
      };
    } catch (err) {
      // On error, return sample data on first page
      if (page === 1) {
        return {
          products: SAMPLE_PRODUCTS,
          categories: SAMPLE_CATEGORIES,
          page: 1,
          hasMore: false,
        };
      }
      return rejectWithValue(err.message);
    }
  },
  {
    condition: (page, { getState }) => {
      const { loadedPages } = getState().product;
      if (loadedPages.includes(page)) {
        return false; // Prevent duplicate fetches - stops the thunk here
      }
    },
  }
);

const productSlice = createSlice({
  name: 'product',
  initialState: {
    // Product Data
    data: [],
    categories: [],
    
    // Loading States
    loading: false,
    error: null,
    
    // Pagination
    page: 0,
    hasMore: true,
    loadedPages: [],
    
    // Shopping Cart
    cart: [],
    
    // Product Detail Modal
    selectedProduct: null,
  },
  reducers: {
    // Cart Actions
    addToCart(state, action) {
      try {
        const product = action.payload;
        // Ensure ID comparison as integers
        const productId = parseInt(product.id, 10);
        const existing = state.cart.find((item) => parseInt(item.id, 10) === productId);
        if (existing) {
          existing.quantity += 1;
        } else {
          state.cart.push({ ...product, quantity: 1 });
        }
        
        // Sync with SQLite (non-blocking, won't crash app if fails)
        cartDB.addToCartDB(product).catch(() => {});
        
        // Sync with MongoDB (non-blocking, create plain copy to avoid proxy issues)
        try {
          const plainCart = JSON.parse(JSON.stringify(state.cart));
          cartService.syncCartToMongoDB(plainCart).catch(() => {});
        } catch (e) {
          // Serialization failed
        }
      } catch (error) {
        // Cart operation failed
      }
    },
    
    removeFromCart(state, action) {
      try {
        const idToRemove = parseInt(action.payload, 10);
        state.cart = state.cart.filter((item) => parseInt(item.id, 10) !== idToRemove);
        
        // Sync with SQLite
        cartDB.removeFromCartDB(action.payload).catch(() => {});
        
        // Sync with MongoDB
        try {
          const plainCart = JSON.parse(JSON.stringify(state.cart));
          cartService.syncCartToMongoDB(plainCart).catch(() => {});
        } catch (e) {
          // Serialization failed
        }
      } catch (error) {
        // Remove operation failed
      }
    },
    
    updateCartQuantity(state, action) {
      try {
        const { id, quantity } = action.payload;
        const itemId = parseInt(id, 10);
        const item = state.cart.find((i) => parseInt(i.id, 10) === itemId);
        if (item) {
          if (quantity <= 0) {
            state.cart = state.cart.filter((i) => parseInt(i.id, 10) !== itemId);
          } else {
            item.quantity = quantity;
          }
        }
        
        // Sync with SQLite
        cartDB.updateCartQuantityDB(id, quantity).catch(() => {});
        
        // Sync with MongoDB
        try {
          const plainCart = JSON.parse(JSON.stringify(state.cart));
          cartService.syncCartToMongoDB(plainCart).catch(() => {});
        } catch (e) {
          // Serialization failed
        }
      } catch (error) {
        // Update operation failed
      }
    },
    
    clearCart(state) {
      state.cart = [];
      // Sync with SQLite
      cartDB.clearCartDB();
      // Sync with MongoDB
      cartService.clearCartInMongoDB();
    },
    
    // Clear cart from Redux and SQLite on logout (MongoDB is preserved)
    clearCartOnLogout(state) {
      state.cart = [];
      // Clear SQLite only
      cartDB.clearCartDB().catch(() => {});
    },
    
    // Modal Actions
    setSelectedProduct(state, action) {
      state.selectedProduct = action.payload;
    },
    
    clearSelectedProduct(state) {
      state.selectedProduct = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Load cart from SQLite
      .addCase(loadCartFromDB.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      // Product data loading
      .addCase(productData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(productData.fulfilled, (state, action) => {
        state.loading = false;
        const { products, categories, page, hasMore } = action.payload;
        
        // Update products (replace on page 1, append on subsequent pages)
        if (page === 1) {
          state.data = products;
        } else {
          state.data.push(...products);
        }
        
        // Update categories (only on first load when categories are returned)
        if (categories && categories.length > 0) {
          state.categories = categories;
        }
        
        // Update pagination state
        state.page = page;
        state.hasMore = hasMore;
        state.loadedPages.push(page);
      })
      .addCase(productData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      });
  },
});

export const {
  addToCart,
  removeFromCart,
  updateCartQuantity,
  clearCart,
  clearCartOnLogout,
  setSelectedProduct,
  clearSelectedProduct,
} = productSlice.actions;

export default productSlice.reducer;

// Selectors
export const selectProducts = (state) => state.product.data;
export const selectCategories = (state) => state.product.categories;
export const selectCartItems = (state) => state.product.cart;
export const selectCartCount = (state) =>
  state.product.cart.reduce((sum, item) => sum + item.quantity, 0);
export const selectCartTotal = (state) =>
  state.product.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
export const selectSelectedProduct = (state) => state.product.selectedProduct;
