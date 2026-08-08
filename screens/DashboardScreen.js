import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, RefreshControl, ActivityIndicator,
} from 'react-native';
import { supabase } from '../lib/supabase';

function startOfTodayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function startOfMonthISO() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export default function DashboardScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [todaySales, setTodaySales] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [monthExpenses, setMonthExpenses] = useState(0);
  const [monthGrossProfit, setMonthGrossProfit] = useState(0);

  const totalSales = todaySales.reduce((sum, s) => sum + s.sale_price * s.qty, 0);
  const totalProfit = todaySales.reduce((sum, s) => sum + s.profit, 0);
  const itemsSold = todaySales.reduce((sum, s) => sum + s.qty, 0);
  const monthNetProfit = monthGrossProfit - monthExpenses;

  const fetchData = useCallback(async () => {
    const since = startOfTodayISO();
    const monthStart = startOfMonthISO();

    const { data: sales } = await supabase
      .from('sales_with_profit')
      .select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false });
    setTodaySales(sales || []);

    const { data: products } = await supabase
      .from('products')
      .select('*')
      .lte('stock_qty', 2)
      .order('stock_qty', { ascending: true });
    setLowStock(products || []);

    const { data: monthSales } = await supabase
      .from('sales_with_profit')
      .select('profit')
      .gte('created_at', monthStart);
    const grossProfit = (monthSales || []).reduce((sum, s) => sum + s.profit, 0);
    setMonthGrossProfit(grossProfit);

    const { data: expenses } = await supabase
      .from('expenses')
      .select('amount')
      .gte('created_at', monthStart);
    const expenseTotal = (expenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
    setMonthExpenses(expenseTotal);

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#B03060" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <>
          <Text style={styles.title}>Today's Dashboard</Text>

          <View style={styles.cardsRow}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Sales</Text>
              <Text style={styles.cardValue}>₹{totalSales}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Profit</Text>
              <Text style={[styles.cardValue, { color: '#2e7d32' }]}>₹{totalProfit}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Items Sold</Text>
              <Text style={styles.cardValue}>{itemsSold}</Text>
            </View>
          </View>

          <View style={styles.monthCard}>
            <Text style={styles.monthTitle}>This Month — True Net Profit</Text>
            <Text style={styles.monthNet}>₹{monthNetProfit}</Text>
            <View style={styles.monthBreakdown}>
              <Text style={styles.monthBreakdownText}>Gross profit: ₹{monthGrossProfit}</Text>
              <Text style={styles.monthBreakdownText}>Expenses: −₹{monthExpenses}</Text>
            </View>
          </View>

          {lowStock.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>⚠️ Low Stock ({lowStock.length})</Text>
              {lowStock.map((item) => (
                <View key={item.id} style={styles.lowStockRow}>
                  <Text style={styles.lowStockName}>{item.name}</Text>
                  <Text style={styles.lowStockQty}>{item.stock_qty} left</Text>
                </View>
              ))}
            </>
          )}

          <Text style={styles.sectionTitle}>Today's Sales ({todaySales.length})</Text>
        </>
      }
      data={todaySales}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View style={styles.saleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.saleName}>{item.product_name}</Text>
            <Text style={styles.saleMeta}>
              Qty {item.qty} · {item.payment_mode.toUpperCase()}
              {item.customer_name ? ` · ${item.customer_name}` : ''}
            </Text>
          </View>
          <Text style={styles.saleAmount}>₹{item.sale_price * item.qty}</Text>
        </View>
      )}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No sales recorded yet today.</Text>
      }
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 16 },
  cardsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  card: {
    flex: 1, backgroundColor: '#fdf0f4', borderRadius: 10,
    padding: 12, alignItems: 'center',
  },
  cardLabel: { fontSize: 12, color: '#888', marginBottom: 4 },
  cardValue: { fontSize: 18, fontWeight: '700', color: '#B03060' },
  monthCard: {
    backgroundColor: '#f0f7f0', borderRadius: 10, padding: 14,
    marginBottom: 20, alignItems: 'center',
  },
  monthTitle: { fontSize: 13, color: '#666', marginBottom: 4 },
  monthNet: { fontSize: 24, fontWeight: '700', color: '#2e7d32' },
  monthBreakdown: { flexDirection: 'row', gap: 16, marginTop: 6 },
  monthBreakdownText: { fontSize: 12, color: '#888' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 8, marginBottom: 10 },
  lowStockRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f5e0e6',
  },
  lowStockName: { fontSize: 14, fontWeight: '600' },
  lowStockQty: { fontSize: 13, color: '#d9534f', fontWeight: '700' },
  saleRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  saleName: { fontSize: 15, fontWeight: '600' },
  saleMeta: { fontSize: 12, color: '#888', marginTop: 2 },
  saleAmount: { fontSize: 15, fontWeight: '700', color: '#B03060' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20, fontSize: 14 },
});
