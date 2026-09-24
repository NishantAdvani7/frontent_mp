import { configureStore } from '@reduxjs/toolkit';
import productReducer from './productsSlice';

export const store = configureStore({
  reducer: {
    product: productReducer, // Single slice managing products, cart, and modal
  },
});
