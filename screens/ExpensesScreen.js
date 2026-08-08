import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { supabase } from '../lib/supabase';

const CATEGORIES = ['rent', 'wages', 'electricity', 'transport', 'other'];

export default function ExpensesScreen() {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('other');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchExpenses = useCallback(async () => {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error) setExpenses(data);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchExpenses();
  };

  const handleAddExpense = async () => {
    if (!description || !amount) {
      Alert.alert('Missing info', 'Description and amount are required.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('expenses').insert({
      description,
      amount: parseFloat(amount),
      category,
    });
    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setDescription(''); setAmount(''); setCategory('other');
      fetchExpenses();
    }
  };

  const thisMonthTotal = expenses
    .filter((e) => {
      const d = new Date(e.created_at);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Expenses</Text>

      <View style={styles.monthCard}>
        <Text style={styles.monthLabel}>This Month</Text>
        <Text style={styles.monthValue}>₹{thisMonthTotal}</Text>
      </View>

      <TextInput style={styles.input} placeholder="Description (e.g. Shop rent)" value={description} onChangeText={setDescription} />
      <TextInput style={styles.input} placeholder="Amount ₹" value={amount} onChangeText={setAmount} keyboardType="numeric" />

      <View style={styles.pillRow}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.pill, category === cat && styles.pillSelected]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.pillText, category === cat && styles.pillTextSelected]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.button} onPress={handleAddExpense} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Adding...' : 'Add Expense'}</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Recent Expenses</Text>
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <View style={styles.expenseRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.expenseDesc}>{item.description}</Text>
              <Text style={styles.expenseMeta}>
                {item.category} · {new Date(item.created_at).toLocaleDateString('en-IN')}
              </Text>
            </View>
            <Text style={styles.expenseAmount}>₹{item.amount}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No expenses logged yet.</Text>}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  monthCard: {
    backgroundColor: '#fdf0f4', borderRadius: 10, padding: 14,
    alignItems: 'center', marginBottom: 16,
  },
  monthLabel: { fontSize: 12, color: '#888' },
  monthValue: { fontSize: 22, fontWeight: '700', color: '#B03060', marginTop: 4 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    padding: 10, marginBottom: 10, fontSize: 15,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  pill: {
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20,
    borderWidth: 1, borderColor: '#ddd',
  },
  pillSelected: { backgroundColor: '#B03060', borderColor: '#B03060' },
  pillText: { fontSize: 12, color: '#444', textTransform: 'capitalize' },
  pillTextSelected: { color: '#fff', fontWeight: '700' },
  button: {
    backgroundColor: '#B03060', padding: 14, borderRadius: 8,
    alignItems: 'center', marginBottom: 16,
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  expenseRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  expenseDesc: { fontSize: 15, fontWeight: '600' },
  expenseMeta: { fontSize: 12, color: '#999', marginTop: 2, textTransform: 'capitalize' },
  expenseAmount: { fontSize: 15, fontWeight: '700', color: '#d9534f' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 12, fontSize: 14 },
});
