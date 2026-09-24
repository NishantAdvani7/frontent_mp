import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Package, Award, MapPin } from 'lucide-react-native';
import Header from '../../src/components/Header';
import { site } from '../../src/constants/site';

const HIGHLIGHTS = [
  {
    icon: Package,
    title: 'Wide Range',
    text: 'Household storage, kitchen, bathroom & utility plastic products.',
  },
  {
    icon: Award,
    title: 'Quality First',
    text: 'Durable, everyday-use plastic goods at honest prices.',
  },
  {
    icon: MapPin,
    title: 'Local Store',
    text: 'Visit us at Agarwal Market, Sardarpura, Jodhpur.',
  },
];

export default function AboutScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="About Us" showCart={false} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <Package size={36} color="#fff" strokeWidth={2.5} />
          </View>
          <Text style={styles.name}>{site.name}</Text>
          <Text style={styles.tagline}>{site.tagline}</Text>
        </View>

        <Text style={styles.story}>
          Manish Plastic has been a trusted name in household plastic goods in
          Jodhpur. From storage solutions to kitchen essentials and
          bathroom accessories, we offer practical products that make everyday
          life easier.
        </Text>

        <Text style={styles.story}>
          Located in the heart of Agarwal Market, Sardarpura. Our focus is simple: quality plastic
          products at fair prices, with friendly service.
        </Text>

        <View style={styles.grid}>
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <View key={item.title} style={styles.card}>
                <View style={styles.iconWrap}>
                  <Icon size={22} color="#0f766e" />
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardText}>{item.text}</Text>
              </View>
            );
          })}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#0f766e',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  tagline: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  story: {
    fontSize: 15,
    lineHeight: 24,
    color: '#475569',
    marginBottom: 16,
  },
  grid: {
    marginTop: 12,
    gap: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  cardText: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 20,
  },
});
