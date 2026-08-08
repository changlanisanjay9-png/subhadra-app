import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Alert, Share,
} from 'react-native';
import { supabase } from '../lib/supabase';

const PAYMENT_MODES = ['cash', 'upi', 'card'];
const SHOP_NAME = 'Subhadra Family Fashion';
const SHOP_LOCATION = 'Janiguda, Semliguda, Koraput, Odisha';

export default function NewSaleScreen() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [qty, setQty] = useState('1');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  const fetchProducts = async () => {
    const { data, error } = await supabase.from('products').select('*').gt('stock_qty', 0);
    if (!error) setProducts(data);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const buildReceiptText = ({ product, qtyNum, paymentMode, customerName, total }) => {
    const date = new Date().toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
    return (
      `${SHOP_NAME}\n` +
      `${SHOP_LOCATION}\n` +
      `--------------------------\n` +
      `Date: ${date}\n` +
      (customerName ? `Customer: ${customerName}\n` : '') +
      `--------------------------\n` +
      `${product.name}\n` +
      `Qty: ${qtyNum} x ₹${product.sell_price} = ₹${total}\n` +
      `--------------------------\n` +
      `Total: ₹${total}\n` +
      `Payment: ${paymentMode.toUpperCase()}\n` +
      `--------------------------\n` +
      `Thank you for shopping with us!`
    );
  };

  const shareReceipt = async (receiptText) => {
    try {
      await Share.share({ message: receiptText });
    } catch (err) {
      Alert.alert('Could not share', err.message);
    }
  };

  const handleRecordSale = async () => {
    if (!selectedProduct || !qty) {
      Alert.alert('Missing info', 'Pick a product and quantity.');
      return;
    }
    const qtyNum = parseInt(qty, 10);
    if (qtyNum > selectedProduct.stock_qty) {
      Alert.alert('Not enough stock', `Only ${selectedProduct.stock_qty} left.`);
      return;
    }

    setLoading(true);
    let customerId = null;

    if (customerPhone) {
      const { data: existing } = await supabase
        .from('customers')
        .select('*')
        .eq('phone', customerPhone)
        .maybeSingle();

      if (existing) {
        customerId = existing.id;
        await supabase
          .from('customers')
          .update({
            total_purchases: (existing.total_purchases || 0) + selectedProduct.sell_price * qtyNum,
            last_visit: new Date().toISOString(),
          })
          .eq('id', existing.id);
      } else {
        const { data: newCust, error: custErr } = await supabase
          .from('customers')
          .insert({
            name: customerName || 'Walk-in',
            phone: customerPhone,
            total_purchases: selectedProduct.sell_price * qtyNum,
          })
          .select()
          .single();
        if (!custErr) customerId = newCust.id;
      }
    }

    const { error: saleErr } = await supabase.from('sales').insert({
      product_id: selectedProduct.id,
      customer_id: customerId,
      qty: qtyNum,
      sale_price: selectedProduct.sell_price,
      payment_mode: paymentMode,
    });

    if (!saleErr) {
      await supabase
        .from('products')
        .update({ stock_qty: selectedProduct.stock_qty - qtyNum })
        .eq('id', selectedProduct.id);
    }

    setLoading(false);

    if (saleErr) {
      Alert.alert('Error', saleErr.message);
    } else {
      const total = selectedProduct.sell_price * qtyNum;
      const receiptText = buildReceiptText({
        product: selectedProduct, qtyNum, paymentMode, customerName, total,
      });
      setLastReceipt(receiptText);
      Alert.alert('Sale recorded', `${qtyNum} x ${selectedProduct.name} — ₹${total}`);
      setSelectedProduct(null); setQty('1'); setCustomerName(''); setCustomerPhone('');
      fetchProducts();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>New Sale</Text>

      <Text style={styles.label}>Select product</Text>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        style={{ maxHeight: 160 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.productPick, selectedProduct?.id === item.id && styles.productPickSelected]}
            onPress={() => setSelectedProduct(item)}
          >
            <Text style={styles.productPickText}>{item.name} — ₹{item.sell_price} (Qty: {item.stock_qty})</Text>
          </TouchableOpacity>
        )}
      />

      <TextInput style={styles.input} placeholder="Quantity sold" value={qty} onChangeText={setQty} keyboardType="numeric" />

      <Text style={styles.label}>Payment mode</Text>
      <View style={styles.row}>
        {PAYMENT_MODES.map((mode) => (
          <TouchableOpacity
            key={mode}
            style={[styles.pill, paymentMode === mode && styles.pillSelected]}
            onPress={() => setPaymentMode(mode)}
          >
            <Text style={[styles.pillText, paymentMode === mode && styles.pillTextSelected]}>{mode.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Customer (optional)</Text>
      <TextInput style={styles.input} placeholder="Customer name" value={customerName} onChangeText={setCustomerName} />
      <TextInput style={styles.input} placeholder="Phone number" value={customerPhone} onChangeText={setCustomerPhone} keyboardType="phone-pad" />

      {selectedProduct && (
        <Text style={styles.total}>
          Total: ₹{selectedProduct.sell_price * (parseInt(qty, 10) || 0)}
        </Text>
      )}

      <TouchableOpacity style={styles.button} onPress={handleRecordSale} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Recording...' : 'Record Sale'}</Text>
      </TouchableOpacity>

      {lastReceipt && (
        <TouchableOpacity style={styles.receiptButton} onPress={() => shareReceipt(lastReceipt)}>
          <Text style={styles.receiptButtonText}>📄 Share Last Receipt</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 8, marginBottom: 6, color: '#444' },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 10, marginBottom: 10, fontSize: 15,
  },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  productPick: {
    padding: 10, borderWidth: 1, borderColor: '#eee', borderRadius: 8, marginBottom: 6,
  },
  productPickSelected: { borderColor: '#B03060', backgroundColor: '#fdf0f4' },
  productPickText: { fontSize: 14 },
  pill: {
    paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20,
    borderWidth: 1, borderColor: '#ddd',
  },
  pillSelected: { backgroundColor: '#B03060', borderColor: '#B03060' },
  pillText: { fontSize: 13, color: '#444' },
  pillTextSelected: { color: '#fff', fontWeight: '700' },
  total: { fontSize: 18, fontWeight: '700', marginVertical: 12, color: '#B03060' },
  button: {
    backgroundColor: '#B03060', padding: 14, borderRadius: 8,
    alignItems: 'center', marginTop: 8,
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  receiptButton: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#B03060',
    padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 10,
  },
  receiptButtonText: { color: '#B03060', fontWeight: '700', fontSize: 14 },
});
