import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Linking, TextInput,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function CustomersScreen() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchCustomers = useCallback(async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('last_visit', { ascending: false });
    if (!error) setCustomers(data);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCustomers();
  };

  const callCustomer = (phone) => {
    Linking.openURL(`tel:${phone}`);
  };

  const whatsappCustomer = (phone) => {
    const cleanPhone = phone.replace(/\D/g, '');
    Linking.openURL(`https://wa.me/91${cleanPhone}`);
  };

  const filtered = customers.filter((c) =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search)
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#B03060" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Customers</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Search by name or phone"
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <View style={styles.customerCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.customerName}>{item.name}</Text>
              <Text style={styles.customerPhone}>{item.phone}</Text>
              <Text style={styles.customerMeta}>
                Total spent: ₹{item.total_purchases || 0}
              </Text>
              <Text style={styles.customerMeta}>
                Last visit: {new Date(item.last_visit).toLocaleDateString('en-IN')}
              </Text>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => callCustomer(item.phone)}>
                <Text style={styles.actionText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.whatsappBtn]} onPress={() => whatsappCustomer(item.phone)}>
                <Text style={styles.actionText}>WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {search ? 'No customers match your search.' : 'No customers yet. They\'ll appear here after their first sale.'}
          </Text>
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  searchInput: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 10, marginBottom: 14, fontSize: 15,
  },
  customerCard: {
    borderBottomWidth: 1, borderBottomColor: '#eee',
    paddingVertical: 12, flexDirection: 'row', alignItems: 'center',
  },
  customerName: { fontSize: 16, fontWeight: '700' },
  customerPhone: { fontSize: 13, color: '#666', marginTop: 2 },
  customerMeta: { fontSize: 12, color: '#999', marginTop: 2 },
  actions: { gap: 6 },
  actionBtn: {
    backgroundColor: '#B03060', paddingVertical: 6, paddingHorizontal: 12,
    borderRadius: 6, alignItems: 'center',
  },
  whatsappBtn: { backgroundColor: '#25D366' },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20, fontSize: 14 },
});
