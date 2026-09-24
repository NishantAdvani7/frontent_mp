import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react-native';
import Header from '../../src/components/Header';
import { site } from '../../src/constants/site';

export default function ContactScreen() {
  const openPhone = () => Linking.openURL(site.phoneHref);
  const openEmail = () => Linking.openURL(`mailto:${site.email}`);
  const openWhatsApp = () => Linking.openURL(site.whatsapp);
  const openMaps = () => {
    const fullAddress = 'Manish Plastic, Agarwal Market, 3rd B Rd, Sardarpura, Jodhpur, Rajasthan 342001';
    const query = encodeURIComponent(fullAddress);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Contact" showCart={false} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>Get in touch</Text>
        <Text style={styles.sub}>
          Visit our store or reach us by phone, WhatsApp or email.
        </Text>

        {/* Address */}
        <TouchableOpacity style={styles.card} onPress={openMaps} activeOpacity={0.8}>
          <View style={styles.iconWrap}>
            <MapPin size={22} color="#0f766e" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Store Address</Text>
            {site.addressLines.map((line) => (
              <Text key={line} style={styles.cardValue}>
                {line}
              </Text>
            ))}
            <Text style={styles.link}>Open in Maps →</Text>
          </View>
        </TouchableOpacity>

        {/* Hours */}
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Clock size={22} color="#0f766e" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Opening Hours</Text>
            <Text style={styles.cardValue}>{site.hours}</Text>
            <Text style={styles.cardHint}>Open all days</Text>
          </View>
        </View>

        {/* Phone */}
        <TouchableOpacity style={styles.card} onPress={openPhone} activeOpacity={0.8}>
          <View style={styles.iconWrap}>
            <Phone size={22} color="#0f766e" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Phone</Text>
            <Text style={styles.cardValue}>{site.phoneDisplay}</Text>
            <Text style={styles.link}>Tap to call →</Text>
          </View>
        </TouchableOpacity>

        {/* WhatsApp */}
        <TouchableOpacity style={styles.card} onPress={openWhatsApp} activeOpacity={0.8}>
          <View style={[styles.iconWrap, { backgroundColor: '#dcfce7' }]}>
            <MessageCircle size={22} color="#16a34a" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>WhatsApp</Text>
            <Text style={styles.cardValue}>{site.phoneDisplay}</Text>
            <Text style={[styles.link, { color: '#16a34a' }]}>Chat on WhatsApp →</Text>
          </View>
        </TouchableOpacity>

        {/* Email */}
        {/* <TouchableOpacity style={styles.card} onPress={openEmail} activeOpacity={0.8}>
          <View style={styles.iconWrap}>
            <Mail size={22} color="#0f766e" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Email</Text>
            <Text style={styles.cardValue}>{site.email}</Text>
            <Text style={styles.link}>Send email →</Text>
          </View>
        </TouchableOpacity> */}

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
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  sub: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 24,
    lineHeight: 20,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardBody: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
    lineHeight: 22,
  },
  cardHint: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  link: {
    fontSize: 13,
    color: '#0f766e',
    fontWeight: '600',
    marginTop: 6,
  },
});
