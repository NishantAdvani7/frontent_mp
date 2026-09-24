import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, MapPin, Clock } from 'lucide-react-native';
import Header from '../../src/components/Header';
import ProductCard from '../../src/components/ProductCard';
import { site } from '../../src/constants/site';
import { productData } from '../../src/store/productsSlice';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  
  // Use unified Redux state
  const datas = useSelector((state) => state.product);
  const { data, loading } = datas;
  
  // Transform data for display
  const products = data.map((product) => ({
    id: product.id,
    category: product.category_id,
    name: product.product_name,
    meta: product.about_product,
    price: product.price,
    image: product.image_url
  }));
  
  const featured = products.slice(0, 4);

  useEffect(() => {
    // Fetch products only if not already loaded
    if (data.length === 0) {
      dispatch(productData(1));
    }
  }, [dispatch, data.length]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title={site.name} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroTagline}>{site.tagline}</Text>
          <Text style={styles.heroTitle}>Quality Plastic{'\n'}for Every Home</Text>
          <Text style={styles.heroSub}>
            Trusted household plastic goods from Jodhpur.
          </Text>
          <TouchableOpacity
            style={styles.heroBtn}
            onPress={() => router.push('/products')}
          >
            <Text style={styles.heroBtnText}>Browse Products</Text>
            <ArrowRight size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Quick info */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <MapPin size={18} color="#0f766e" />
            <Text style={styles.infoText} numberOfLines={2}>
              {site.addressLines[0]}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <Clock size={18} color="#0f766e" />
            <Text style={styles.infoText}>{site.hours}</Text>
          </View>
        </View>

        {/* Featured */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured Products</Text>
            <TouchableOpacity onPress={() => router.push('/products')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          {loading && data.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#0f766e" />
              <Text style={styles.loadingText}>Loading products...</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {featured.map((product) => (
                <View key={product.id} style={styles.gridItem}>
                  <ProductCard
                    product={product}
                    onPress={() => router.push(`/product/${product.id}`)}
                  />
                </View>
              ))}
            </View>
          )}
        </View>

        {/* CTA */}
        <View style={styles.cta}>
          <Text style={styles.ctaTitle}>Visit our store</Text>
          <Text style={styles.ctaText}>
            {site.addressLines.join(', ')}
          </Text>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => router.push('/contact')}
          >
            <Text style={styles.ctaBtnText}>Get Directions & Contact</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  hero: {
    backgroundColor: '#0f766e',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 36,
  },
  heroTagline: {
    color: '#99f6e4',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
    marginBottom: 10,
  },
  heroSub: {
    color: '#ccfbf1',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  heroBtnText: {
    color: '#0f766e',
    fontWeight: '700',
    fontSize: 15,
  },
  infoRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: -20,
    gap: 12,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  seeAll: {
    fontSize: 14,
    color: '#0f766e',
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  gridItem: {
    width: (width - 44) / 2,
    marginHorizontal: 6,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  cta: {
    marginHorizontal: 16,
    marginTop: 28,
    backgroundColor: '#ecfdf5',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f766e',
    marginBottom: 6,
  },
  ctaText: {
    fontSize: 14,
    color: '#334155',
    textAlign: 'center',
    marginBottom: 16,
  },
  ctaBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  ctaBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
});
