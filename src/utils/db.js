import { supabase } from './supabaseClient';

// Helper to determine slot based on system hours
export const getCurrentTimeSlot = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 19) return 'noon'; // Recognized as noon
  return 'night';
};

export const db = {
  // Customers
  getCustomers: async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  addCustomer: async (name, phone) => {
    const { data, error } = await supabase
      .from('customers')
      .insert([{
        id: `cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        name: name.trim(),
        phone: phone.trim() || 'N/A'
      }])
      .select();
    if (error) throw error;
    return data ? data[0] : null;
  },

  updateCustomer: async (id, name, phone) => {
    const { error } = await supabase
      .from('customers')
      .update({ name: name.trim(), phone: phone.trim() })
      .eq('id', id);
    if (error) throw error;
  },

  deleteCustomer: async (id) => {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Food items presets catalog
  getItems: async () => {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  addItem: async (name, defaultPrice) => {
    const { data, error } = await supabase
      .from('items')
      .insert([{
        id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        name: name.trim(),
        defaultPrice: parseFloat(defaultPrice)
      }])
      .select();
    if (error) throw error;
    return data ? data[0] : null;
  },

  updateItem: async (id, name, defaultPrice) => {
    const { error } = await supabase
      .from('items')
      .update({ name: name.trim(), defaultPrice: parseFloat(defaultPrice) })
      .eq('id', id);
    if (error) throw error;
  },

  deleteItem: async (id) => {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Sales
  getSales: async () => {
    const { data, error } = await supabase
      .from('sales')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  addSale: async ({ customerId, date, timeSlot, itemName, quantity, unitPrice, discountAmount = 0, discountReason = '' }) => {
    const qty = parseFloat(quantity);
    const price = parseFloat(unitPrice);
    const discount = parseFloat(discountAmount) || 0;
    const netTotal = parseFloat(((qty * price) - discount).toFixed(2));

    const { data, error } = await supabase
      .from('sales')
      .insert([{
        id: `sale_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        customerId,
        date,
        timeSlot: timeSlot || 'morning',
        itemName: itemName.trim(),
        quantity: qty,
        unitPrice: price,
        discountAmount: discount,
        discountReason: discount ? discountReason.trim() : '',
        netTotal
      }])
      .select();
    if (error) throw error;
    return data ? data[0] : null;
  },

  deleteSale: async (id) => {
    const { error } = await supabase
      .from('sales')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  updateSaleDiscount: async (saleId, discountAmount, discountReason) => {
    const { data: salesList, error: fetchErr } = await supabase
      .from('sales')
      .select('*')
      .eq('id', saleId);
    
    if (fetchErr) throw fetchErr;
    if (!salesList || salesList.length === 0) throw new Error('Sale not found');
    const sale = salesList[0];

    const baseCost = sale.quantity * sale.unitPrice;
    const discount = parseFloat(discountAmount) || 0;
    const netTotal = parseFloat(Math.max(0, baseCost - discount).toFixed(2));

    const { error } = await supabase
      .from('sales')
      .update({
        discountAmount: discount,
        discountReason: discount !== 0 ? discountReason.trim() : '',
        netTotal
      })
      .eq('id', saleId);
    if (error) throw error;
  },

  applyBulkDiscount: async (saleIds, totalDiscountAmount, discountReason) => {
    const { data: salesList, error: fetchErr } = await supabase
      .from('sales')
      .select('*')
      .in('id', saleIds);
    if (fetchErr) throw fetchErr;

    const totalBaseCost = salesList.reduce((acc, s) => acc + (s.quantity * s.unitPrice), 0);
    if (totalBaseCost <= 0) return;

    const updatePromises = salesList.map(async (sale) => {
      const baseCost = sale.quantity * sale.unitPrice;
      const proportion = baseCost / totalBaseCost;
      const allottedDiscount = parseFloat((proportion * totalDiscountAmount).toFixed(2));
      const discountAmount = allottedDiscount > 0 ? Math.min(baseCost, allottedDiscount) : allottedDiscount;
      const netTotal = parseFloat(Math.max(0, baseCost - discountAmount).toFixed(2));

      const { error } = await supabase
        .from('sales')
        .update({
          discountAmount,
          discountReason: discountAmount !== 0 ? discountReason.trim() : '',
          netTotal
        })
        .eq('id', sale.id);
      if (error) throw error;
    });

    await Promise.all(updatePromises);
  },

  // Payments
  getPayments: async () => {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  addPayment: async ({ customerId, date, timeSlot, amount }) => {
    const amt = parseFloat(amount);
    const { data, error } = await supabase
      .from('payments')
      .insert([{
        id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        customerId,
        date,
        timeSlot: timeSlot || 'morning',
        amount: amt
      }])
      .select();
    if (error) throw error;
    return data ? data[0] : null;
  },

  deletePayment: async (id) => {
    const { error } = await supabase
      .from('payments')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Settlements to Chief
  getSettlements: async () => {
    const { data, error } = await supabase
      .from('settlements')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  addSettlement: async ({ date, amount }) => {
    const amt = parseFloat(amount);
    const { data, error } = await supabase
      .from('settlements')
      .insert([{
        id: `set_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        date,
        amount: amt
      }])
      .select();
    if (error) throw error;
    return data ? data[0] : null;
  },

  deleteSettlement: async (id) => {
    const { error } = await supabase
      .from('settlements')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // In-memory calculations combining tables
  calculateSummary: (customersList, salesList, paymentsList, settlementsList) => {
    const customersWithBalances = customersList.map(customer => {
      const customerSales = salesList.filter(s => s.customerId === customer.id);
      const customerPayments = paymentsList.filter(p => p.customerId === customer.id);

      const totalPurchased = customerSales.reduce((acc, s) => acc + s.netTotal, 0);
      const totalPaid = customerPayments.reduce((acc, p) => acc + p.amount, 0);
      const outstandingBalance = parseFloat((totalPurchased - totalPaid).toFixed(2));

      return {
        ...customer,
        totalPurchased,
        totalPaid,
        outstandingBalance
      };
    });

    const totalOutstanding = customersWithBalances.reduce((acc, c) => acc + Math.max(0, c.outstandingBalance), 0);
    const totalCollected = paymentsList.reduce((acc, p) => acc + p.amount, 0);
    const totalSettledToChief = settlementsList.reduce((acc, s) => acc + s.amount, 0);
    const totalSales = salesList.reduce((acc, s) => acc + s.netTotal, 0);

    const cashOnHand = Math.max(0, totalCollected - totalSettledToChief);
    const totalOwedToChief = Math.max(0, totalSales - totalSettledToChief);

    return {
      totalOutstanding: parseFloat(totalOutstanding.toFixed(2)),
      totalCollected: parseFloat(totalCollected.toFixed(2)),
      totalSettledToChief: parseFloat(totalSettledToChief.toFixed(2)),
      cashOnHand: parseFloat(cashOnHand.toFixed(2)),
      totalOwedToChief: parseFloat(totalOwedToChief.toFixed(2)),
      customersWithBalances
    };
  },

  // Security App Settings (Passcode PIN)
  getSecurityPin: async () => {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'security_pin')
      .single();
    if (error) {
      // Fallback gracefully if table isn't created or query fails
      console.warn("Could not load security PIN from database, using fallback:", error.message);
      return '12345';
    }
    return data?.value || '12345';
  },

  updateSecurityPin: async (newPin) => {
    const { error } = await supabase
      .from('app_settings')
      .upsert({ key: 'security_pin', value: newPin });
    if (error) throw error;
    return true;
  }
};
