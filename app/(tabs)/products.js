import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../../src/components/Header';
import ProductCard from '../../src/components/ProductCard';
import { productData } from '../../src/store/productsSlice';

const { width } = Dimensions.get('window');

export default function ProductsScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  
  // Use unified Redux state
  const datas = useSelector((state) => state.product);
  const { data, categories, loading } = datas;
  
  const [selectedCategory, setSelectedCategory] = React.useState('All');

  useEffect(() => {
    // Fetch products only if not already loaded
    if (data.length === 0) {
      dispatch(productData(1));
    }
  }, [dispatch, data.length]);
  
  // Transform data for display
  const products = data.map((product) => ({
    id: product.id,
    category: product.category_id,
    name: product.product_name,
    meta: product.about_product,
    price: product.price,
    image: product.image_url
  }));
  
  // Build category list with All option
  const categoryList = useMemo(() => {
    const cats = categories.map((cat) => ({
      id: cat.id,
      label: cat.title || cat.label,
    }));
    return [{ id: 'All', label: 'All' }, ...cats];
  }, [categories]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  const renderItem = ({ item }) => (
    <View style={styles.gridItem}>
      <ProductCard
        product={item}
        onPress={() => router.push(`/product/${item.id}`)}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Products" />

      {/* Categories */}
      <View style={styles.categoriesWrap}>
        <FlatList
          horizontal
          data={categoryList}
          keyExtractor={(item) => String(item.id)}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categories}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.chip,
                selectedCategory === item.id && styles.chipActive,
              ]}
              onPress={() => setSelectedCategory(item.id)}
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === item.id && styles.chipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading && data.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0f766e" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.row}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.empty}>No products in this category</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  categoriesWrap: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  categories: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#0f766e',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  chipTextActive: {
    color: '#fff',
  },
  list: {
    padding: 16,
    paddingBottom: 40,
  },
  row: {
    justifyContent: 'space-between',
  },
  gridItem: {
    width: (width - 44) / 2,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  empty: {
    color: '#94a3b8',
    fontSize: 15,
  },
});
