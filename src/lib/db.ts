import { supabaseAdmin as supabase } from './supabase';
import { Product, Order, CustomOrderInquiry, Review, User, StudioExpense, ClientRecord, InventoryItem, InventoryLog, InventoryLogAction } from '@/types';

function formatProductFromDb(row: any): Product {
  const stockCount = Number(row.stock_count ?? row.stockCount) || 0;
  return {
    id: row.id,
    productCode: row.product_code || row.productCode || '',
    name: row.name,
    category: row.category,
    categoryLabel: row.category_label || row.categoryLabel || (row.category === 'texture' ? 'Texture Art' : row.category === 'thread' ? 'Thread Art' : 'Canvas Art'),
    price: Number(row.price),
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    dimensions: row.dimensions || '',
    medium: row.medium || '',
    depth: row.depth || '',
    featured: Boolean(row.featured),
    bestSeller: Boolean(row.best_seller ?? row.bestSeller),
    inStock: stockCount > 0 ? true : row.in_stock !== false,
    stockCount,
    rating: Number(row.rating) || 5.0,
    reviewsCount: Number(row.reviews_count ?? row.reviewsCount) || 0,
    description: row.description || '',
    details: Array.isArray(row.details) ? row.details : (typeof row.details === 'string' ? JSON.parse(row.details) : []),
    images: Array.isArray(row.images) ? row.images : (typeof row.images === 'string' ? JSON.parse(row.images) : []),
    colorPalette: Array.isArray(row.color_palette ?? row.colorPalette) ? (row.color_palette ?? row.colorPalette) : (typeof row.color_palette === 'string' ? JSON.parse(row.color_palette) : []),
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
    shippingAddress: typeof row.shipping_address === 'string' ? JSON.parse(row.shipping_address) : (row.shipping_address || {}),
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []),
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

function formatReviewFromDb(row: any): Review {
  return {
    id: row.id,
    productId: row.product_id || row.productId || undefined,
    author: row.author,
    city: row.city || 'India',
    rating: Number(row.rating) || 5,
    title: row.title || 'Exceptional Art',
    comment: row.comment || '',
    date: row.date || 'Recent',
    artworkPurchased: row.artwork_purchased || row.artworkPurchased || undefined,
    verifiedBuyer: row.verified_buyer !== false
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

export const db = {
  // Products
  getProducts: async (category?: string, search?: string): Promise<Product[]> => {
    let query = supabase.from('products').select('*');
    if (category && category !== 'all') {
      query = query.eq('category', category);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    let list = data.map(formatProductFromDb);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    return list;
  },

  getProductById: async (id: string): Promise<Product | null> => {
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
    if (error || !data) return null;
    return formatProductFromDb(data);
  },

  addProduct: async (productData: Omit<Product, 'id'> & { id?: string }): Promise<Product> => {
    const newId = productData.id || `tintoza-custom-${Date.now()}`;
    const stockCount = Math.max(0, Math.round(Number(productData.stockCount) || 0));
    const row = {
      id: newId,
      product_code: productData.productCode || '',
      name: productData.name,
      category: productData.category,
      category_label: productData.categoryLabel,
      price: productData.price,
      original_price: productData.originalPrice || null,
      dimensions: productData.dimensions,
      medium: productData.medium,
      depth: productData.depth,
      featured: productData.featured || false,
      best_seller: productData.bestSeller || false,
      in_stock: stockCount > 0,
      stock_count: stockCount,
      rating: productData.rating || 5.0,
      reviews_count: productData.reviewsCount || 0,
      description: productData.description,
      details: productData.details || [],
      images: productData.images || [],
      color_palette: productData.colorPalette || [],
      badge: productData.badge || null
    };
    const { data, error } = await supabase.from('products').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return formatProductFromDb(data);
  },

  updateProduct: async (id: string, updates: Partial<Product>): Promise<Product | null> => {
    const rowUpdates: any = {};
    if (updates.productCode !== undefined) rowUpdates.product_code = updates.productCode;
    if (updates.name !== undefined) rowUpdates.name = updates.name;
    if (updates.category !== undefined) rowUpdates.category = updates.category;
    if (updates.categoryLabel !== undefined) rowUpdates.category_label = updates.categoryLabel;
    if (updates.price !== undefined) rowUpdates.price = updates.price;
    if (updates.originalPrice !== undefined) rowUpdates.original_price = updates.originalPrice;
    if (updates.dimensions !== undefined) rowUpdates.dimensions = updates.dimensions;
    if (updates.medium !== undefined) rowUpdates.medium = updates.medium;
    if (updates.depth !== undefined) rowUpdates.depth = updates.depth;
    if (updates.featured !== undefined) rowUpdates.featured = updates.featured;
    if (updates.bestSeller !== undefined) rowUpdates.best_seller = updates.bestSeller;
    if (updates.stockCount !== undefined) {
      const count = Math.max(0, Math.round(Number(updates.stockCount) || 0));
      rowUpdates.stock_count = count;
      rowUpdates.in_stock = count > 0;
    } else if (updates.inStock !== undefined) {
      rowUpdates.in_stock = updates.inStock;
    }
    if (updates.description !== undefined) rowUpdates.description = updates.description;
    if (updates.details !== undefined) rowUpdates.details = updates.details;
    if (updates.images !== undefined) rowUpdates.images = updates.images;
    if (updates.colorPalette !== undefined) rowUpdates.color_palette = updates.colorPalette;
    if (updates.badge !== undefined) rowUpdates.badge = updates.badge;

    const { data, error } = await supabase.from('products').update(rowUpdates).eq('id', id).select().single();
    if (error || !data) return null;
    return formatProductFromDb(data);
  },

  deleteProduct: async (id: string): Promise<boolean> => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    return !error;
  },

  // Orders
  getOrders: async (userId?: string): Promise<Order[]> => {
    let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (userId) {
      query = query.eq('user_id', userId);
    }
    const { data, error } = await query;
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

    // Update or insert client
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
        await supabase.from('clients').insert([{
          id: `cli-${Date.now()}`,
          name: orderData.customerName,
          phone: clientPhone,
          email: orderData.customerEmail,
          city: `${orderData.shippingAddress.city}, ${orderData.shippingAddress.state}`,
          total_orders: 1,
          lifetime_spend: orderData.total,
          last_order_date: new Date().toISOString().split('T')[0],
          status: orderData.total > 20000 ? 'VIP Collector' : 'Active'
        }]);
      }
    }

    return formatOrderFromDb(data);
  },

  updateOrderStatus: async (orderId: string, status: Order['status']): Promise<Order | null> => {
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .select()
      .single();
    if (error || !data) return null;
    return formatOrderFromDb(data);
  },

  // Clients
  getClients: async (): Promise<ClientRecord[]> => {
    const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(formatClientFromDb);
  },

  // Custom Orders / Inquiries
  getInquiries: async (): Promise<CustomOrderInquiry[]> => {
    const { data, error } = await supabase.from('custom_orders').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(formatInquiryFromDb);
  },

  createInquiry: async (inquiryData: Omit<CustomOrderInquiry, 'id' | 'createdAt' | 'status'>): Promise<CustomOrderInquiry> => {
    const row = {
      id: `inq-${Date.now()}`,
      name: inquiryData.name,
      email: inquiryData.email,
      phone: inquiryData.phone,
      art_type: inquiryData.artType,
      dimensions: inquiryData.dimensions,
      palette_preferences: inquiryData.palettePreferences,
      room_type: inquiryData.roomType,
      budget_range: inquiryData.budgetRange,
      notes: inquiryData.notes,
      reference_url: inquiryData.referenceUrl || null,
      status: 'New'
    };
    const { data, error } = await supabase.from('custom_orders').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return formatInquiryFromDb(data);
  },

  updateInquiryStatus: async (id: string, status: CustomOrderInquiry['status']): Promise<CustomOrderInquiry | null> => {
    const { data, error } = await supabase.from('custom_orders').update({ status }).eq('id', id).select().single();
    if (error || !data) return null;
    return formatInquiryFromDb(data);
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
      category: expenseData.category,
      amount: expenseData.amount,
      date: expenseData.date || new Date().toISOString().split('T')[0],
      notes: expenseData.notes || null
    };
    const { data, error } = await supabase.from('expenses').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return formatExpenseFromDb(data);
  },

  deleteExpense: async (id: string): Promise<boolean> => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    return !error;
  },

  // Revenue & Financial Metrics
  getFinancialSummary: async () => {
    const [ordersRes, expensesRes] = await Promise.all([
      supabase.from('orders').select('*'),
      supabase.from('expenses').select('*')
    ]);

    const orders = (ordersRes.data || []).map(formatOrderFromDb);
    const expenses = (expensesRes.data || []).map(formatExpenseFromDb);

    const totalRevenue = orders.reduce((sum, ord) => sum + (ord.total || 0), 0);
    const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const netProfit = totalRevenue - totalExpenses;
    const totalOrdersCount = orders.length;
    const averageOrderValue = totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;

    return {
      totalRevenue,
      totalExpenses,
      netProfit,
      totalOrdersCount,
      averageOrderValue,
      orders,
      expenses
    };
  },

  // Reviews
  getReviews: async (productId?: string): Promise<Review[]> => {
    let query = supabase.from('reviews').select('*').order('created_at', { ascending: false });
    if (productId) {
      query = query.eq('product_id', productId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map(formatReviewFromDb);
  },

  addReview: async (reviewData: Omit<Review, 'id' | 'date'>): Promise<Review> => {
    const row = {
      id: `rev-${Date.now()}`,
      product_id: reviewData.productId || null,
      author: reviewData.author,
      city: reviewData.city || 'India',
      rating: reviewData.rating,
      title: reviewData.title,
      comment: reviewData.comment,
      date: 'Just now',
      artwork_purchased: reviewData.artworkPurchased || null,
      verified_buyer: reviewData.verifiedBuyer !== false
    };
    const { data, error } = await supabase.from('reviews').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return formatReviewFromDb(data);
  },

  // Users & Auth
  findUserByEmail: async (email: string): Promise<User | null> => {
    const { data, error } = await supabase.from('users').select('*').ilike('email', email).limit(1);
    if (error || !data || data.length === 0) return null;
    const u = data[0];
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: u.role || 'customer',
      avatar: u.avatar || undefined,
      addresses: typeof u.addresses === 'string' ? JSON.parse(u.addresses) : (u.addresses || [])
    };
  },

  findUserByPhone: async (phone: string): Promise<User | null> => {
    const { data, error } = await supabase.from('users').select('*').eq('phone', phone).limit(1);
    if (error || !data || data.length === 0) return null;
    const u = data[0];
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: u.role || 'customer',
      avatar: u.avatar || undefined,
      addresses: typeof u.addresses === 'string' ? JSON.parse(u.addresses) : (u.addresses || [])
    };
  },

  createUser: async (userData: Partial<User> & { name: string; email?: string; phone?: string }): Promise<User> => {
    const row = {
      id: `usr-${Date.now()}`,
      name: userData.name,
      email: userData.email || '',
      phone: userData.phone || '',
      role: userData.role || (userData.phone === '8300602443' ? 'owner' : 'customer'),
      avatar: userData.avatar || null,
      addresses: userData.addresses || []
    };
    const { data, error } = await supabase.from('users').insert([row]).select().single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone || '',
      role: data.role || 'customer',
      avatar: data.avatar || undefined,
      addresses: typeof data.addresses === 'string' ? JSON.parse(data.addresses) : (data.addresses || [])
    };
  },

  // Inventory Items & Item Count Management
  getInventoryItems: async (): Promise<InventoryItem[]> => {
    const { data, error } = await supabase
      .from('inventory_items')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error || !data) return [];
    return data.map((row: any) => ({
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
  },

  getInventoryLogs: async (itemId?: string): Promise<InventoryLog[]> => {
    let query = supabase
      .from('inventory_logs')
      .select('*')
      .order('created_at', { ascending: false });
    if (itemId) {
      query = query.eq('item_id', itemId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((row: any) => ({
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
  },

  addInventoryItem: async (itemData: {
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
  }): Promise<InventoryItem> => {
    const newId = `inv-${Date.now()}`;
    const qty = Math.max(0, Math.round(Number(itemData.quantity) || 0));
    const unit = itemData.unit || 'pcs';
    const unitPrice = Number(itemData.unitPrice) || 0;
    const now = new Date().toISOString();

    const row = {
      id: newId,
      name: itemData.name.trim(),
      category: itemData.category,
      sku: itemData.sku || '',
      unit,
      quantity: qty,
      min_stock: Math.max(0, Math.round(Number(itemData.minStock) || 5)),
      unit_price: unitPrice,
      supplier: itemData.supplier || '',
      location: itemData.location || '',
      details: itemData.details || '',
      updated_at: now,
      created_at: now
    };

    const { data, error } = await supabase.from('inventory_items').insert([row]).select().single();
    if (error) throw new Error(error.message);

    if (qty > 0) {
      await supabase.from('inventory_logs').insert([{
        id: `invlog-${Date.now()}`,
        item_id: newId,
        item_name: row.name,
        action: 'Initial Stock',
        quantity_change: qty,
        previous_qty: 0,
        new_qty: qty,
        unit,
        cost_amount: qty * unitPrice,
        notes: itemData.details || 'Initial inventory entry'
      }]);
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

  updateInventoryItemDetails: async (
    id: string,
    updates: Partial<{
      name: string;
      category: string;
      sku: string;
      unit: string;
      minStock: number;
      unitPrice: number;
      supplier: string;
      location: string;
      details: string;
    }>
  ): Promise<InventoryItem | null> => {
    const rowUpdates: any = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) rowUpdates.name = updates.name;
    if (updates.category !== undefined) rowUpdates.category = updates.category;
    if (updates.sku !== undefined) rowUpdates.sku = updates.sku;
    if (updates.unit !== undefined) rowUpdates.unit = updates.unit;
    if (updates.minStock !== undefined) rowUpdates.min_stock = Math.max(0, Math.round(Number(updates.minStock)));
    if (updates.unitPrice !== undefined) rowUpdates.unit_price = Number(updates.unitPrice) || 0;
    if (updates.supplier !== undefined) rowUpdates.supplier = updates.supplier;
    if (updates.location !== undefined) rowUpdates.location = updates.location;
    if (updates.details !== undefined) rowUpdates.details = updates.details;

    const { data, error } = await supabase
      .from('inventory_items')
      .update(rowUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error || !data) return null;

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
      updatedAt: data.updated_at,
      createdAt: data.created_at
    };
  },

  adjustInventoryCount: async (params: {
    id: string;
    mode: 'in' | 'out' | 'set';
    amount: number;
    costAmount?: number;
    notes?: string;
  }): Promise<{ item: InventoryItem; log: InventoryLog } | null> => {
    const { data: current, error: fetchErr } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('id', params.id)
      .single();

    if (fetchErr || !current) return null;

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

    if (updErr || !updated) return null;

    const logRow = {
      id: `invlog-${Date.now()}`,
      item_id: updated.id,
      item_name: updated.name,
      action,
      quantity_change: quantityChange,
      previous_qty: prevQty,
      new_qty: newQty,
      unit: updated.unit || 'pcs',
      cost_amount: Number(params.costAmount) || 0,
      notes: params.notes || ''
    };

    const { data: logData } = await supabase.from('inventory_logs').insert([logRow]).select().single();

    return {
      item: {
        id: updated.id,
        name: updated.name,
        category: updated.category,
        sku: updated.sku || '',
        unit: updated.unit || 'pcs',
        quantity: Number(updated.quantity) || 0,
        minStock: Number(updated.min_stock) || 0,
        unitPrice: Number(updated.unit_price) || 0,
        supplier: updated.supplier || '',
        location: updated.location || '',
        details: updated.details || '',
        updatedAt: updated.updated_at,
        createdAt: updated.created_at
      },
      log: {
        id: logData?.id || logRow.id,
        itemId: logRow.item_id,
        itemName: logRow.item_name,
        action,
        quantityChange,
        previousQty: prevQty,
        newQty,
        unit: logRow.unit,
        costAmount: logRow.cost_amount,
        notes: logRow.notes,
        createdAt: logData?.created_at || now
      }
    };
  },

  deleteInventoryItem: async (id: string): Promise<boolean> => {
    const { error } = await supabase.from('inventory_items').delete().eq('id', id);
    return !error;
  }
};
