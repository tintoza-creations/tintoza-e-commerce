import { supabaseClient as supabase } from './supabase-client';
import {
  Product,
  Order,
  CustomOrderInquiry,
  User,
  StudioExpense,
  ClientRecord,
  InventoryItem,
  InventoryLog,
  InventoryLogAction,
  ShippingAddress
} from '@/types';
import { ExpenseCategory } from '@/enums/category.enum';

const OWNER_PHONE = '8300602443';
const OWNER_OTP = '654321';

const OWNER_USER: User = {
  id: 'usr-owner-01',
  name: 'Indhu Vijay (Owner)',
  email: 'owner@tintoza.com',
  phone: OWNER_PHONE,
  role: 'owner',
};

function formatProductFromDb(row: any): Product {
  const rawStock = row.stock_count ?? row.stockCount;
  const stockCount =
    rawStock === null || rawStock === undefined || rawStock === ''
      ? undefined
      : Math.max(0, Math.round(Number(rawStock) || 0));
  const priceQty = Math.max(1, Math.round(Number(row.price_qty ?? row.priceQty) || 1));
  return {
    id: row.id,
    productCode: row.product_code || row.productCode || '',
    name: row.name,
    category: row.category,
    categoryLabel:
      row.category_label ||
      row.categoryLabel ||
      (row.category === 'texture' ? 'Texture Art' : row.category === 'thread' ? 'Thread Art' : 'Canvas Art'),
    price: Number(row.price),
    priceQty,
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    dimensions: row.dimensions || '',
    medium: row.medium || '',
    depth: row.depth || '',
    featured: Boolean(row.featured),
    bestSeller: Boolean(row.best_seller ?? row.bestSeller),
    inStock: stockCount === undefined ? row.in_stock !== false : stockCount > 0,
    stockCount,
    rating: Number(row.rating) || 5.0,
    reviewsCount: Number(row.reviews_count ?? row.reviewsCount) || 0,
    description: row.description || '',
    details: Array.isArray(row.details) ? row.details : typeof row.details === 'string' ? JSON.parse(row.details) : [],
    images: Array.isArray(row.images) ? row.images : typeof row.images === 'string' ? JSON.parse(row.images) : [],
    colorPalette: Array.isArray(row.color_palette ?? row.colorPalette)
      ? row.color_palette ?? row.colorPalette
      : typeof row.color_palette === 'string'
      ? JSON.parse(row.color_palette)
      : [],
    badge: row.badge || undefined
  };
}

function formatOrderFromDb(row: any): Order {
  return {
    id: row.id,
    orderNumber: row.order_number || row.orderNumber,
    userId: row.user_id || row.userId || undefined,
    customerName: row.customer_name || row.customerName,
    customerEmail: row.customer_email || row.customerEmail,
    customerPhone: row.customer_phone || row.customerPhone || undefined,
    shippingAddress:
      typeof row.shipping_address === 'string' ? JSON.parse(row.shipping_address) : row.shipping_address || {},
    items: typeof row.items === 'string' ? JSON.parse(row.items) : row.items || [],
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    shipping: Number(row.shipping) || 0,
    total: Number(row.total) || 0,
    status: row.status || 'Order Placed',
    createdAt: row.created_at || row.createdAt || new Date().toISOString()
  };
}

function formatInquiryFromDb(row: any): CustomOrderInquiry {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    artType: row.art_type || row.artType || 'texture',
    dimensions: row.dimensions || '',
    palettePreferences: row.palette_preferences || row.palettePreferences || '',
    roomType: row.room_type || row.roomType || '',
    budgetRange: row.budget_range || row.budgetRange || '',
    notes: row.notes || '',
    referenceUrl: row.reference_url || row.referenceUrl || undefined,
    status: row.status || 'New',
    createdAt: row.created_at || row.createdAt || new Date().toISOString()
  };
}

function formatExpenseFromDb(row: any): StudioExpense {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    amount: Number(row.amount) || 0,
    date: row.date || new Date().toISOString().split('T')[0],
    notes: row.notes || undefined
  };
}

function formatClientFromDb(row: any): ClientRecord {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    email: row.email || '',
    city: row.city || '',
    totalOrders: Number(row.total_orders ?? row.totalOrders) || 0,
    lifetimeSpend: Number(row.lifetime_spend ?? row.lifetimeSpend) || 0,
    lastOrderDate: row.last_order_date || row.lastOrderDate || new Date().toISOString().split('T')[0],
    status: row.status || 'Active'
  };
}

function cleanImageUrls(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  return images
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean)
    .slice(0, 5);
}

export const ownerService = {
  // Auth
  isOwnerPhone: (phone: string): boolean => {
    const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
    return cleanPhone === OWNER_PHONE;
  },

  sendOwnerOtp: async (phone: string): Promise<{ success: boolean; role?: string; error?: string }> => {
    const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'Please enter a valid 10-digit mobile number' };
    }
    if (cleanPhone !== OWNER_PHONE) {
      return { success: false, error: 'Only authorized owner mobile number is allowed to sign in.' };
    }
    return { success: true, role: 'owner' };
  },

  verifyOwnerOtp: async (phone: string, otp: string): Promise<{ success: boolean; user?: User; error?: string }> => {
    const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
    const trimmedOtp = (otp || '').trim();
    if (cleanPhone !== OWNER_PHONE) {
      return { success: false, error: 'Only authorized owner mobile number is allowed to sign in.' };
    }
    if (!trimmedOtp || trimmedOtp.length !== 6) {
      return { success: false, error: 'Please enter a valid 6-digit verification code' };
    }
    if (trimmedOtp === OWNER_OTP) {
      return { success: true, user: OWNER_USER };
    }
    return { success: false, error: 'Invalid verification code. Please check and try again.' };
  },

  // Inventory
  getInventory: async (): Promise<{ items: InventoryItem[]; logs: InventoryLog[] }> => {
    const [itemsRes, logsRes] = await Promise.all([
      supabase.from('inventory_items').select('*').order('updated_at', { ascending: false }),
      supabase.from('inventory_logs').select('*').order('created_at', { ascending: false })
    ]);

    const items: InventoryItem[] = (itemsRes.data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      category: row.category || '',
      sku: row.sku || '',
      unit: row.unit || 'pcs',
      quantity: Number(row.quantity) || 0,
      minStock: Number(row.min_stock ?? row.minStock) || 0,
      unitPrice: Number(row.unit_price ?? row.unitPrice) || 0,
      supplier: row.supplier || '',
      location: row.location || '',
      details: row.details || '',
      updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
      createdAt: row.created_at || new Date().toISOString()
    }));

    const logs: InventoryLog[] = (logsRes.data || []).map((row: any) => ({
      id: row.id,
      itemId: row.item_id,
      itemName: row.item_name,
      action: (row.action || 'Stock In') as InventoryLogAction,
      quantityChange: Number(row.quantity_change) || 0,
      previousQty: Number(row.previous_qty) || 0,
      newQty: Number(row.new_qty) || 0,
      unit: row.unit || 'pcs',
      costAmount: Number(row.cost_amount) || 0,
      notes: row.notes || '',
      createdAt: row.created_at || new Date().toISOString()
    }));

    return { items, logs };
  },

  addInventoryItem: async (input: {
    name: string;
    category: string;
    sku?: string;
    unit?: string;
    quantity: number;
    minStock?: number;
    unitPrice?: number;
    supplier?: string;
    location?: string;
    details?: string;
    recordExpense?: boolean;
    expenseAmount?: number;
  }): Promise<InventoryItem> => {
    const newId = `inv-${Date.now()}`;
    const qty = Math.max(0, Math.round(Number(input.quantity) || 0));
    const unit = input.unit || 'pcs';
    const unitPrice = Number(input.unitPrice) || 0;
    const now = new Date().toISOString();

    const row = {
      id: newId,
      name: input.name.trim(),
      category: input.category,
      sku: input.sku || '',
      unit,
      quantity: qty,
      min_stock: Math.max(0, Math.round(Number(input.minStock) || 5)),
      unit_price: unitPrice,
      supplier: input.supplier || '',
      location: input.location || '',
      details: input.details || '',
      updated_at: now,
      created_at: now
    };

    const { data, error } = await supabase.from('inventory_items').insert([row]).select().single();
    if (error) throw new Error(error.message);

    if (qty > 0) {
      await supabase.from('inventory_logs').insert([
        {
          id: `invlog-${Date.now()}`,
          item_id: newId,
          item_name: row.name,
          action: 'Initial Stock',
          quantity_change: qty,
          previous_qty: 0,
          new_qty: qty,
          unit,
          cost_amount: qty * unitPrice,
          notes: input.details || 'Initial inventory entry'
        }
      ]);
    }

    if (input.recordExpense) {
      const amt = Number(input.expenseAmount) > 0 ? Number(input.expenseAmount) : qty * unitPrice;
      if (amt > 0) {
        await ownerService.addExpense({
          title: `Inventory Purchase: ${row.name} (${qty} ${unit})`,
          category: row.category,
          amount: amt,
          date: new Date().toISOString().split('T')[0],
          notes: input.supplier ? `Supplier: ${input.supplier}` : 'Initial inventory stock purchase'
        });
      }
    }

    return {
      id: data.id,
      name: data.name,
      category: data.category,
      sku: data.sku || '',
      unit: data.unit || 'pcs',
      quantity: Number(data.quantity) || 0,
      minStock: Number(data.min_stock) || 0,
      unitPrice: Number(data.unit_price) || 0,
      supplier: data.supplier || '',
      location: data.location || '',
      details: data.details || '',
      updatedAt: data.updated_at || now,
      createdAt: data.created_at || now
    };
  },

  updateInventoryDetails: async (
    id: string,
    updates: {
      name: string;
      category: string;
      sku?: string;
      unit?: string;
      minStock?: number;
      unitPrice?: number;
      supplier?: string;
      location?: string;
      details?: string;
    }
  ) => {
    const { data, error } = await supabase
      .from('inventory_items')
      .update({
        name: updates.name,
        category: updates.category,
        sku: updates.sku || '',
        unit: updates.unit || 'pcs',
        min_stock: Math.max(0, Math.round(Number(updates.minStock) || 0)),
        unit_price: Number(updates.unitPrice) || 0,
        supplier: updates.supplier || '',
        location: updates.location || '',
        details: updates.details || '',
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to update inventory item');
    return data;
  },

  adjustInventoryCount: async (params: {
    id: string;
    mode: 'in' | 'out' | 'set';
    amount: number;
    notes?: string;
    recordExpense?: boolean;
    expenseAmount?: number;
  }) => {
    const { data: current, error: fetchErr } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('id', params.id)
      .single();

    if (fetchErr || !current) throw new Error('Inventory item not found');

    const prevQty = Number(current.quantity) || 0;
    const amt = Math.max(0, Math.round(Number(params.amount) || 0));
    let newQty = prevQty;
    let action: InventoryLogAction = 'Stock In';

    if (params.mode === 'in') {
      newQty = prevQty + amt;
      action = 'Stock In';
    } else if (params.mode === 'out') {
      newQty = Math.max(0, prevQty - amt);
      action = 'Stock Out';
    } else {
      newQty = amt;
      action = 'Set Count';
    }

    const quantityChange = newQty - prevQty;
    const now = new Date().toISOString();

    const { data: updated, error: updErr } = await supabase
      .from('inventory_items')
      .update({ quantity: newQty, updated_at: now })
      .eq('id', params.id)
      .select()
      .single();

    if (updErr || !updated) throw new Error(updErr?.message || 'Failed to update stock count');

    await supabase.from('inventory_logs').insert([
      {
        id: `invlog-${Date.now()}`,
        item_id: updated.id,
        item_name: updated.name,
        action,
        quantity_change: quantityChange,
        previous_qty: prevQty,
        new_qty: newQty,
        unit: updated.unit || 'pcs',
        cost_amount: Number(params.expenseAmount) || 0,
        notes: params.notes || ''
      }
    ]);

    if (params.mode === 'in' && params.recordExpense && Number(params.expenseAmount) > 0) {
      await ownerService.addExpense({
        title: `Inventory Restock: ${updated.name} (+${amt} ${updated.unit || 'pcs'})`,
        category: updated.category,
        amount: Number(params.expenseAmount),
        date: new Date().toISOString().split('T')[0],
        notes: params.notes || (updated.supplier ? `Supplier: ${updated.supplier}` : 'Stock restock')
      });
    }

    return { quantity: newQty, unit: updated.unit || 'pcs' };
  },

  deleteInventoryItem: async (id: string) => {
    const { error } = await supabase.from('inventory_items').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // Products
  getProducts: async (): Promise<Product[]> => {
    const { data, error } = await supabase.from('products').select('*');
    if (error || !data) return [];
    return data.map(formatProductFromDb);
  },

  addProduct: async (input: {
    productCode?: string;
    name: string;
    category: string;
    categoryLabel: string;
    price: number;
    priceQty?: number;
    originalPrice?: number;
    stockCount?: number | null;
    dimensions?: string;
    medium?: string;
    images?: string[];
    description?: string;
  }): Promise<Product> => {
    const newId = `tintoza-custom-${Date.now()}`;
    const hasStock = input.stockCount !== undefined && input.stockCount !== null && !Number.isNaN(Number(input.stockCount));
    const stockCount = hasStock ? Math.max(0, Math.round(Number(input.stockCount))) : null;
    const priceQty = Math.max(1, Math.round(Number(input.priceQty) || 1));
    const row = {
      id: newId,
      product_code: (input.productCode || '').trim(),
      name: input.name,
      category: input.category,
      category_label: input.categoryLabel,
      price: Number(input.price),
      price_qty: priceQty,
      original_price: input.originalPrice || null,
      dimensions: input.dimensions || '',
      medium: input.medium || '',
      depth: '',
      featured: false,
      best_seller: false,
      in_stock: stockCount === null ? true : stockCount > 0,
      stock_count: stockCount,
      rating: 5.0,
      reviews_count: 0,
      description: input.description || '',
      details: [],
      images: cleanImageUrls(input.images),
      color_palette: [],
      badge: null
    };
    const { data, error } = await supabase.from('products').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return formatProductFromDb(data);
  },

  updateProduct: async (id: string, updates: Omit<Partial<Product>, 'stockCount'> & { stockCount?: number | null }): Promise<Product> => {
    const rowUpdates: any = {};
    if (updates.productCode !== undefined) rowUpdates.product_code = updates.productCode;
    if (updates.name !== undefined) rowUpdates.name = updates.name;
    if (updates.category !== undefined) rowUpdates.category = updates.category;
    if (updates.categoryLabel !== undefined) rowUpdates.category_label = updates.categoryLabel;
    if (updates.price !== undefined) rowUpdates.price = updates.price;
    if (updates.priceQty !== undefined) rowUpdates.price_qty = Math.max(1, Math.round(Number(updates.priceQty) || 1));
    if (updates.originalPrice !== undefined) rowUpdates.original_price = updates.originalPrice;
    if (updates.dimensions !== undefined) rowUpdates.dimensions = updates.dimensions;
    if (updates.medium !== undefined) rowUpdates.medium = updates.medium;
    if (updates.description !== undefined) rowUpdates.description = updates.description;
    if (updates.images !== undefined) rowUpdates.images = cleanImageUrls(updates.images);
    if ('stockCount' in updates) {
      if (updates.stockCount === null || updates.stockCount === undefined) {
        rowUpdates.stock_count = null;
        rowUpdates.in_stock = true;
      } else {
        const count = Math.max(0, Math.round(Number(updates.stockCount) || 0));
        rowUpdates.stock_count = count;
        rowUpdates.in_stock = count > 0;
      }
    }

    const { data, error } = await supabase.from('products').update(rowUpdates).eq('id', id).select().single();
    if (error || !data) throw new Error(error?.message || 'Failed to update product');
    return formatProductFromDb(data);
  },

  deleteProduct: async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // Orders
  getOrders: async (): Promise<Order[]> => {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(formatOrderFromDb);
  },

  createOrder: async (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>): Promise<Order> => {
    const orderNumber = `TZ-${Math.floor(10000 + Math.random() * 90000)}`;
    const newId = `ord-${Date.now()}`;
    const row = {
      id: newId,
      order_number: orderNumber,
      user_id: orderData.userId || null,
      customer_name: orderData.customerName,
      customer_email: orderData.customerEmail,
      customer_phone: orderData.customerPhone || null,
      shipping_address: orderData.shippingAddress,
      items: orderData.items,
      subtotal: orderData.subtotal,
      discount: orderData.discount,
      shipping: orderData.shipping,
      total: orderData.total,
      status: orderData.status || 'Order Placed'
    };
    const { data, error } = await supabase.from('orders').insert([row]).select().single();
    if (error) throw new Error(error.message);

    const clientPhone = orderData.customerPhone || '';
    if (orderData.customerEmail || clientPhone) {
      const { data: existingClients } = await supabase
        .from('clients')
        .select('*')
        .or(`email.eq.${orderData.customerEmail},phone.eq.${clientPhone}`)
        .limit(1);

      if (existingClients && existingClients.length > 0) {
        const client = existingClients[0];
        await supabase
          .from('clients')
          .update({
            total_orders: (client.total_orders || 0) + 1,
            lifetime_spend: (client.lifetime_spend || 0) + orderData.total,
            last_order_date: new Date().toISOString().split('T')[0]
          })
          .eq('id', client.id);
      } else {
        await supabase.from('clients').insert([
          {
            id: `cli-${Date.now()}`,
            name: orderData.customerName,
            phone: clientPhone,
            email: orderData.customerEmail,
            city: `${orderData.shippingAddress.city}, ${orderData.shippingAddress.state}`,
            total_orders: 1,
            lifetime_spend: orderData.total,
            last_order_date: new Date().toISOString().split('T')[0],
            status: orderData.total > 20000 ? 'VIP Collector' : 'Active'
          }
        ]);
      }
    }

    return formatOrderFromDb(data);
  },

  updateOrderStatus: async (orderId: string, status: Order['status']) => {
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update order');
    return formatOrderFromDb(data);
  },

  // Clients & Custom Inquiries
  getClients: async (): Promise<ClientRecord[]> => {
    const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(formatClientFromDb);
  },

  getInquiries: async (): Promise<CustomOrderInquiry[]> => {
    const { data, error } = await supabase.from('custom_orders').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(formatInquiryFromDb);
  },

  updateInquiryStatus: async (id: string, status: CustomOrderInquiry['status']) => {
    const { error } = await supabase.from('custom_orders').update({ status }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  // Expenses
  getExpenses: async (): Promise<StudioExpense[]> => {
    const { data, error } = await supabase.from('expenses').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(formatExpenseFromDb);
  },

  addExpense: async (expenseData: Omit<StudioExpense, 'id'>): Promise<StudioExpense> => {
    const row = {
      id: `exp-${Date.now()}`,
      title: expenseData.title,
      category: expenseData.category || ExpenseCategory.RAW_MATERIALS,
      amount: Number(expenseData.amount),
      date: expenseData.date || new Date().toISOString().split('T')[0],
      notes: expenseData.notes || null
    };
    const { data, error } = await supabase.from('expenses').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return formatExpenseFromDb(data);
  },

  deleteExpense: async (id: string) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ========================================================
  // CUSTOMER AUTH (MOBILE-ONLY LOGIN & REGISTRATION), ADDRESSES & ORDERS
  // ========================================================
  loginCustomerByPhone: async (
    phone: string
  ): Promise<{ success: boolean; user?: User; token?: string; notRegistered?: boolean; error?: string }> => {
    const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'Please enter a valid 10-digit mobile number.' };
    }
    if (cleanPhone === OWNER_PHONE) {
      return {
        success: false,
        error: 'This number belongs to the owner account. Please use a customer mobile number.'
      };
    }

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('phone', cleanPhone)
      .eq('role', 'customer')
      .limit(1);

    if (error) {
      return { success: false, error: error.message };
    }

    if (!data || data.length === 0) {
      return {
        success: false,
        notRegistered: true,
        error: 'Mobile number is not registered yet. Please register to continue.'
      };
    }

    const row = data[0];
    const addresses: ShippingAddress[] =
      typeof row.addresses === 'string' ? JSON.parse(row.addresses) : row.addresses || [];

    const customer: User = {
      id: row.id,
      name: row.name || `Customer ${cleanPhone.slice(-4)}`,
      email: row.email || '',
      phone: row.phone,
      role: 'customer',
      addresses
    };

    const persistentToken = `tintoza_cust_${customer.id}_${cleanPhone}`;
    return { success: true, user: customer, token: persistentToken };
  },

  registerCustomer: async (input: {
    name: string;
    phone: string;
    address: Omit<ShippingAddress, 'id' | 'isDefault'>;
  }): Promise<{ success: boolean; user?: User; token?: string; error?: string }> => {
    const cleanPhone = (input.phone || '').replace(/\D/g, '').slice(-10);
    const trimmedName = (input.name || '').trim();

    if (!trimmedName) {
      return { success: false, error: 'Please enter your full name.' };
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'Please enter a valid 10-digit mobile number.' };
    }
    if (cleanPhone === OWNER_PHONE) {
      return {
        success: false,
        error: 'This number is reserved for owner access. Please use a different mobile number.'
      };
    }
    if (!input.address.street.trim() || !input.address.city.trim()) {
      return { success: false, error: 'Please enter your complete delivery address and city.' };
    }

    // If customer phone already exists, sign them in instead of creating duplicate
    const { data: existing } = await supabase
      .from('users')
      .select('*')
      .eq('phone', cleanPhone)
      .eq('role', 'customer')
      .limit(1);

    if (existing && existing.length > 0) {
      const existingRow = existing[0];
      const existingAddresses: ShippingAddress[] =
        typeof existingRow.addresses === 'string'
          ? JSON.parse(existingRow.addresses)
          : existingRow.addresses || [];
      const customer: User = {
        id: existingRow.id,
        name: existingRow.name,
        email: existingRow.email || '',
        phone: existingRow.phone,
        role: 'customer',
        addresses: existingAddresses
      };
      return {
        success: true,
        user: customer,
        token: `tintoza_cust_${customer.id}_${cleanPhone}`
      };
    }

    const firstAddress: ShippingAddress = {
      id: `addr-${Date.now()}`,
      label: input.address.label?.trim() || 'Home',
      fullName: input.address.fullName?.trim() || trimmedName,
      phone: input.address.phone?.trim() || cleanPhone,
      street: input.address.street.trim(),
      city: input.address.city.trim(),
      state: input.address.state.trim() || '-',
      postalCode: input.address.postalCode.trim() || '-',
      country: input.address.country || 'India',
      isDefault: true
    };

    const userId = `usr-cust-${Date.now()}`;
    const userRow = {
      id: userId,
      name: trimmedName,
      email: `${cleanPhone}@customer.tintoza.local`,
      phone: cleanPhone,
      role: 'customer',
      addresses: [firstAddress]
    };

    const { data, error } = await supabase.from('users').insert([userRow]).select().single();
    if (error || !data) {
      return { success: false, error: error?.message || 'Registration failed.' };
    }

    // Also ensure customer exists in clients table
    const { data: existingClient } = await supabase
      .from('clients')
      .select('id')
      .eq('phone', cleanPhone)
      .limit(1);

    if (!existingClient || existingClient.length === 0) {
      await supabase.from('clients').insert([
        {
          id: `cli-${Date.now()}`,
          name: trimmedName,
          phone: cleanPhone,
          email: '',
          city: `${firstAddress.city}, ${firstAddress.state}`,
          total_orders: 0,
          lifetime_spend: 0,
          last_order_date: new Date().toISOString().split('T')[0],
          status: 'Active'
        }
      ]);
    }

    const customer: User = {
      id: data.id,
      name: data.name,
      email: data.email || '',
      phone: data.phone,
      role: 'customer',
      addresses: [firstAddress]
    };

    return {
      success: true,
      user: customer,
      token: `tintoza_cust_${customer.id}_${cleanPhone}`
    };
  },

  refreshCustomerProfile: async (userId: string): Promise<User | null> => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .eq('role', 'customer')
      .single();
    if (error || !data) return null;
    const addresses: ShippingAddress[] =
      typeof data.addresses === 'string' ? JSON.parse(data.addresses) : data.addresses || [];
    return {
      id: data.id,
      name: data.name,
      email: data.email || '',
      phone: data.phone || '',
      role: 'customer',
      addresses
    };
  },

  saveCustomerAddresses: async (userId: string, addresses: ShippingAddress[]): Promise<ShippingAddress[]> => {
    const { data, error } = await supabase
      .from('users')
      .update({ addresses })
      .eq('id', userId)
      .eq('role', 'customer')
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update addresses');
    return typeof data.addresses === 'string' ? JSON.parse(data.addresses) : data.addresses || [];
  },

  getCustomerOrders: async (userId: string, phone?: string): Promise<Order[]> => {
    let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (phone) {
      query = query.or(`user_id.eq.${userId},customer_phone.eq.${phone}`);
    } else {
      query = query.eq('user_id', userId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map(formatOrderFromDb);
  },

  placeCustomerOrder: async (params: {
    customer: User;
    address: ShippingAddress;
    items: { product: Product; quantity: number }[];
  }): Promise<Order> => {
    const total = params.items.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0);

    // Build order items
    const orderItems = params.items.map((entry) => ({
      productId: entry.product.id,
      productName: entry.product.productCode
        ? `[${entry.product.productCode}] ${entry.product.name}`
        : entry.product.name,
      price: entry.product.price,
      quantity: entry.quantity,
      image: entry.product.images?.[0] || '',
      size: entry.product.dimensions || ''
    }));

    const order = await ownerService.createOrder({
      userId: params.customer.id,
      customerName: params.address.fullName || params.customer.name,
      customerEmail: params.customer.email || `${params.customer.phone}@customer.tintoza.local`,
      customerPhone: params.address.phone || params.customer.phone,
      shippingAddress: params.address,
      items: orderItems,
      subtotal: total,
      discount: 0,
      shipping: 0,
      total,
      status: 'Order Placed'
    });

    // Decrement stock_count on ordered products only when Available Qty is tracked
    for (const entry of params.items) {
      if (entry.product.stockCount !== undefined && entry.product.stockCount !== null) {
        const currentCount = Number(entry.product.stockCount);
        const nextCount = Math.max(0, currentCount - entry.quantity);
        await ownerService.updateProduct(entry.product.id, { stockCount: nextCount });
      }
    }

    return order;
  }
};
