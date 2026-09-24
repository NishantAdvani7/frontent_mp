import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { Provider, useDispatch } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
import { store } from '../src/store';
import ProductDetailModal from '../src/components/ProductDetailModal';
import UpdateModal from '../src/components/UpdateModal';
import { initDatabase } from '../src/services/cartDatabase';
import { initOrdersDatabase } from '../src/services/ordersDatabase';
import { loadCartFromDB } from '../src/store/productsSlice';
import versionService from '../src/services/versionService';
import { APP_VERSION } from '../src/constants/site';

function AppContent() {
  const dispatch = useDispatch();
  const [updateModal, setUpdateModal] = useState({
    visible: false,
    versionOld: '',
    versionNew: '',
  });

  useEffect(() => {
    // Initialize SQLite databases and load cart
    const initApp = async () => {
      try {
        await initDatabase();
        await initOrdersDatabase();
        dispatch(loadCartFromDB());
        
        // Check for app updates
        checkForUpdates();
      } catch (error) {
        // App initialization error
      }
    };

    initApp();
  }, []);

  const checkForUpdates = async () => {
    try {
      const currentVersion = APP_VERSION;
      const result = await versionService.checkForUpdate(currentVersion);
      
      if (result.needsUpdate) {
        setUpdateModal({
          visible: true,
          versionOld: result.versionOld,
          versionNew: result.versionNew,
        });
      }
    } catch (error) {
      // Silent fail - don't show error to user
    }
  };

  const closeUpdateModal = () => {
    setUpdateModal({
      visible: false,
      versionOld: '',
      versionNew: '',
    });
  };

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#f8fafc' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="product/[id]"
          options={{
            headerShown: true,
            title: 'Product',
            headerTintColor: '#0f766e',
            headerStyle: { backgroundColor: '#fff' },
          }}
        />
        <Stack.Screen
          name="cart"
          options={{
            headerShown: true,
            title: 'Your Cart',
            headerTintColor: '#0f766e',
            headerStyle: { backgroundColor: '#fff' },
            presentation: 'modal',
          }}
        />
      </Stack>
      
      {/* Global Product Detail Modal */}
      <ProductDetailModal />
      
      {/* Update Available Modal */}
      <UpdateModal
        visible={updateModal.visible}
        onClose={closeUpdateModal}
        versionOld={updateModal.versionOld}
        versionNew={updateModal.versionNew}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}
