import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function AddStockScreen() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setProducts(data);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleAddProduct = async () => {
    if (!name || !sellPrice || !stockQty) {
      Alert.alert('Missing info', 'Name, sell price, and quantity are required.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('products').insert({
      name,
      category,
      cost_price: parseFloat(costPrice) || 0,
      sell_price: parseFloat(sellPrice),
      stock_qty: parseInt(stockQty, 10),
    });
    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setName(''); setCategory(''); setCostPrice(''); setSellPrice(''); setStockQty('');
      fetchProducts();
      Alert.alert('Added', `${name} added to stock.`);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.title}>Add Stock</Text>

      <TextInput style={styles.input} placeholder="Item name (e.g. Cotton Saree - Blue)" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Category (e.g. Saree, Kurti, Lehenga)" value={category} onChangeText={setCategory} />
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.half]} placeholder="Cost price ₹" value={costPrice} onChangeText={setCostPrice} keyboardType="numeric" />
        <TextInput style={[styles.input, styles.half]} placeholder="Sell price ₹" value={sellPrice} onChangeText={setSellPrice} keyboardType="numeric" />
      </View>
      <TextInput style={styles.input} placeholder="Quantity" value={stockQty} onChangeText={setStockQty} keyboardType="numeric" />

      <TouchableOpacity style={styles.button} onPress={handleAddProduct} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Adding...' : 'Add to Stock'}</Text>
      </TouchableOpacity>

      <Text style={styles.subtitle}>Current Stock ({products.length})</Text>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.productRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productMeta}>{item.category} · ₹{item.sell_price} · Qty: {item.stock_qty}</Text>
            </View>
            {item.stock_qty <= 2 && <Text style={styles.lowStock}>LOW</Text>}
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  subtitle: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 10, marginBottom: 10, fontSize: 15,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  button: {
    backgroundColor: '#B03060', padding: 14, borderRadius: 8,
    alignItems: 'center', marginBottom: 10,
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  productRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  productName: { fontSize: 15, fontWeight: '600' },
  productMeta: { fontSize: 13, color: '#666' },
  lowStock: { color: '#fff', backgroundColor: '#d9534f', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, fontSize: 11, fontWeight: '700' },
});
