'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import OwnerLogin from '@/components/OwnerLogin';
import InventorySection from '@/components/InventorySection';
import {
  Product,
  Order,
  StudioExpense,
  ClientRecord,
  CustomOrderInquiry,
  InventoryItem,
  InventoryLog
} from '@/types';
import { ExpenseCategory } from '@/enums/category.enum';
import { formatINR } from '@/lib/utils';
import {
  Package,
  ShoppingBag,
  Users,
  TrendingUp,
  Receipt,
  Plus,
  Trash2,
  CheckCircle2,
  Truck,
  Search,
  Phone,
  Mail,
  MapPin,
  LogOut,
  X,
  RefreshCw,
  Boxes,
  PackageCheck,
  Check,
  ClipboardList
} from 'lucide-react';

type OwnerTab = 'inventory' | 'expenses' | 'revenue' | 'orders' | 'products' | 'clients' | 'inquiries';

export default function OwnerPortalPage() {
  const { user, authChecked, isOwner, logout } = useAuth();

  // Default to Inventory & Item Count under Account & Finance
  const [activeTab, setActiveTab] = useState<OwnerTab>('inventory');

  // Data states (100% from Supabase)
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [inquiries, setInquiries] = useState<CustomOrderInquiry[]>([]);
  const [expenses, setExpenses] = useState<StudioExpense[]>([]);
  const [financials, setFinancials] = useState<{
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    totalOrdersCount: number;
    averageOrderValue: number;
  }>({
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
    totalOrdersCount: 0,
    averageOrderValue: 0
  });

  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Add Product modal states
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState<string>('texture');
  const [customCategoryText, setCustomCategoryText] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductOriginalPrice, setNewProductOriginalPrice] = useState('');
  const [newProductDimensions, setNewProductDimensions] = useState('24" x 36" (60 x 90 cm)');
  const [newProductMedium, setNewProductMedium] = useState('Plaster & Acrylic on Canvas');
  const [newProductImageUrl, setNewProductImageUrl] = useState('');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Add Expense modal states
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<string>(ExpenseCategory.CANVAS_BOARD);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>('all');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseNotes, setExpenseNotes] = useState('');

  // Add Order modal states (so owner can directly record client orders too)
  const [isAddOrderOpen, setIsAddOrderOpen] = useState(false);
  const [orderCustomerName, setOrderCustomerName] = useState('');
  const [orderCustomerPhone, setOrderCustomerPhone] = useState('');
  const [orderCustomerEmail, setOrderCustomerEmail] = useState('');
  const [orderCity, setOrderCity] = useState('');
  const [orderState, setOrderState] = useState('');
  const [orderItemName, setOrderItemName] = useState('');
  const [orderItemQty, setOrderItemQty] = useState('1');
  const [orderTotalAmount, setOrderTotalAmount] = useState('');
  const [orderStageFilter, setOrderStageFilter] = useState<'all' | 'Order Placed' | 'Need to Order' | 'Delivered'>('all');

  // Delivery confirmation modal for orders (logs delivery expense only when Delivered)
  const [deliveringOrder, setDeliveringOrder] = useState<Order | null>(null);
  const [deliveryCost, setDeliveryCost] = useState<string>('250');
  const [deliveryVendorNotes, setDeliveryVendorNotes] = useState<string>('');

  // Dynamic categories: Predefined enum + existing DB categories + custom categories
  const availableExpenseCategories = useMemo(() => {
    const enumCats = Object.values(ExpenseCategory) as string[];
    const dbCats = expenses.map(e => e.category).filter(Boolean);
    return Array.from(new Set([...enumCats, ...dbCats, ...customCategories]));
  }, [expenses, customCategories]);

  // Fetch all owner management data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [resInv, resProd, resOrd, resCli, resInq, resExp, resFin] = await Promise.all([
        fetch('/api/owner/inventory').then(r => r.json()),
        fetch('/api/owner/products').then(r => r.json()),
        fetch('/api/owner/orders').then(r => r.json()),
        fetch('/api/owner/clients').then(r => r.json()),
        fetch('/api/custom-orders').then(r => r.json()),
        fetch('/api/owner/expenses').then(r => r.json()),
        fetch('/api/owner/financials').then(r => r.json())
      ]);

      if (resInv.success) {
        setInventoryItems(resInv.items || []);
        setInventoryLogs(resInv.logs || []);
      }
      if (resProd.success) setProducts(resProd.products || []);
      if (resOrd.success) setOrders(resOrd.orders || []);
      if (resCli.success) setClients(resCli.clients || []);
      if (resInq.success) setInquiries(resInq.inquiries || []);
      if (resExp.success) setExpenses(resExp.expenses || []);
      if (resFin.success) {
        setFinancials({
          totalRevenue: resFin.totalRevenue || 0,
          totalExpenses: resFin.totalExpenses || 0,
          netProfit: resFin.netProfit || 0,
          totalOrdersCount: resFin.totalOrdersCount || 0,
          averageOrderValue: resFin.averageOrderValue || 0
        });
      }
    } catch (err) {
      console.error('Failed to load owner data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOwner) {
      fetchAllData();
    }
  }, [isOwner]);

  const showNotification = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  // Add Product handler
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName || !newProductPrice) {
      alert('Please enter product title and price');
      return;
    }

    const catKey = newProductCategory === 'custom' ? (customCategoryText || 'custom') : newProductCategory;
    const catLabel =
      catKey === 'texture'
        ? 'Texture Art'
        : catKey === 'thread'
        ? 'Thread Art'
        : catKey === 'canvas'
        ? 'Canvas Art'
        : customCategoryText || 'Custom Category';

    try {
      const res = await fetch('/api/owner/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProductName,
          category: catKey,
          categoryLabel: catLabel,
          price: Number(newProductPrice),
          originalPrice: newProductOriginalPrice ? Number(newProductOriginalPrice) : undefined,
          dimensions: newProductDimensions,
          medium: newProductMedium,
          images: newProductImageUrl ? [newProductImageUrl] : [],
          description: newProductDesc || `${catLabel} item`
        })
      });

      const data = await res.json();
      if (data.success) {
        showNotification(`Added item "${newProductName}"`);
        setIsAddProductOpen(false);
        setNewProductName('');
        setNewProductPrice('');
        setNewProductOriginalPrice('');
        setNewProductImageUrl('');
        setNewProductDesc('');
        fetchAllData();
      } else {
        alert(data.error || 'Failed to add item');
      }
    } catch {
      alert('Error creating item');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" from catalog?`)) return;
    try {
      const res = await fetch(`/api/owner/products?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showNotification(`Item "${name}" deleted`);
        setProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch {
      alert('Failed to delete item');
    }
  };

  // Add Order handler
  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderCustomerName || !orderItemName || !orderTotalAmount) {
      alert('Please enter customer name, item name, and amount.');
      return;
    }

    const totalNum = Number(orderTotalAmount) || 0;
    const qtyNum = Math.max(1, Number(orderItemQty) || 1);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: orderCustomerName.trim(),
          customerEmail: orderCustomerEmail.trim() || `${orderCustomerPhone || 'client'}@tintoza.local`,
          customerPhone: orderCustomerPhone.trim(),
          shippingAddress: {
            fullName: orderCustomerName.trim(),
            street: '-',
            city: orderCity.trim() || '-',
            state: orderState.trim() || '-',
            postalCode: '-',
            country: 'India'
          },
          items: [
            {
              productId: `custom-${Date.now()}`,
              productName: orderItemName.trim(),
              price: Math.round(totalNum / qtyNum),
              quantity: qtyNum,
              image: ''
            }
          ],
          subtotal: totalNum,
          discount: 0,
          shipping: 0,
          total: totalNum
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Order #${data.order?.orderNumber || ''} added`);
        setIsAddOrderOpen(false);
        setOrderCustomerName('');
        setOrderCustomerPhone('');
        setOrderCustomerEmail('');
        setOrderCity('');
        setOrderState('');
        setOrderItemName('');
        setOrderItemQty('1');
        setOrderTotalAmount('');
        fetchAllData();
      } else {
        alert(data.error || 'Failed to add order');
      }
    } catch {
      alert('Error adding order');
    }
  };

  const promptDeliveryStatus = (order: Order) => {
    setDeliveringOrder(order);
    setDeliveryCost(order.shipping > 0 ? String(order.shipping) : '250');
    setDeliveryVendorNotes(`Courier delivery for ${order.customerName}`);
  };

  const handleConfirmDeliveryWithExpense = async () => {
    if (!deliveringOrder) return;
    const cost = Number(deliveryCost) || 0;
    await handleUpdateOrderStatus(deliveringOrder.id, 'Delivered', cost, deliveryVendorNotes);
    setDeliveringOrder(null);
  };

  // Update order status (ONLY records delivery expense when status === 'Delivered')
  const handleUpdateOrderStatus = async (
    orderId: string,
    status: Order['status'],
    customDeliveryCost?: number,
    vendorNotes?: string
  ) => {
    try {
      const res = await fetch('/api/owner/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status })
      });
      const data = await res.json();
      if (data.success) {
        setOrders(prev => prev.map(o => (o.id === orderId ? { ...o, status } : o)));

        if (status === 'Delivered') {
          const targetOrder = orders.find(o => o.id === orderId);
          const finalCost =
            customDeliveryCost !== undefined
              ? customDeliveryCost
              : targetOrder && targetOrder.shipping > 0
              ? targetOrder.shipping
              : 250;
          const orderNum = targetOrder?.orderNumber || orderId;
          const patronName = targetOrder?.customerName || 'Client';

          try {
            const expRes = await fetch('/api/owner/expenses', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                title: `Order Delivery: #${orderNum} (${patronName})`,
                category: ExpenseCategory.SHIPPING,
                amount: Number(finalCost),
                date: new Date().toISOString().split('T')[0],
                notes: vendorNotes || `Delivery expense for order #${orderNum}`
              })
            });
            const expData = await expRes.json();
            if (expData.success && expData.expense) {
              setExpenses(prev => [expData.expense, ...prev]);
              showNotification(`Order #${orderNum} marked Delivered and ${formatINR(finalCost)} added to Expenses`);
              fetchAllData();
              return;
            }
          } catch (e) {
            console.error('Failed to auto-record delivery expense:', e);
          }
        }

        showNotification(`Order updated to ${status}`);
      }
    } catch {
      alert('Failed to update order status');
    }
  };

  const handleUpdateInquiryStatus = async (inquiryId: string, status: CustomOrderInquiry['status']) => {
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inquiryId, status })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Enquiry updated to ${status}`);
        setInquiries(prev => prev.map(i => (i.id === inquiryId ? { ...i, status } : i)));
      }
    } catch {
      alert('Failed to update enquiry status');
    }
  };

  // Add Expense handler
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCategory =
      (expenseCategory === '__custom__' ? customCategoryInput.trim() : expenseCategory) ||
      ExpenseCategory.RAW_MATERIALS;
    if (!expenseTitle || !expenseAmount) {
      alert('Please enter expense title and amount');
      return;
    }
    if (expenseCategory === '__custom__' && !customCategoryInput.trim()) {
      alert('Please enter a custom category name');
      return;
    }

    try {
      const res = await fetch('/api/owner/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: expenseTitle,
          category: finalCategory,
          amount: Number(expenseAmount),
          date: expenseDate,
          notes: expenseNotes
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Expense of ${formatINR(Number(expenseAmount))} saved`);
        setIsAddExpenseOpen(false);
        setExpenseTitle('');
        setExpenseAmount('');
        setExpenseNotes('');
        setCustomCategoryInput('');
        setCustomCategories(prev => Array.from(new Set([...prev, finalCategory])));
        setExpenseCategory(finalCategory);
        fetchAllData();
      } else {
        alert(data.error || 'Failed to save expense');
      }
    } catch {
      alert('Error saving expense');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Delete this expense entry?')) return;
    try {
      const res = await fetch(`/api/owner/expenses?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showNotification('Expense deleted');
        setExpenses(prev => prev.filter(e => e.id !== id));
        fetchAllData();
      }
    } catch {
      alert('Failed to delete expense');
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.categoryLabel.toLowerCase().includes(productSearch.toLowerCase());
    const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const normalizedOrderStage = (status: Order['status']): 'Order Placed' | 'Need to Order' | 'Delivered' => {
    if (status === 'Delivered') return 'Delivered';
    if (status === 'Need to Order' || status === 'Crafting' || status === 'Shipped') return 'Need to Order';
    return 'Order Placed';
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 text-sm text-slate-600 font-sans">
        Loading...
      </div>
    );
  }

  // Direct Owner Login if not signed in
  if (!user || !isOwner) {
    return <OwnerLogin />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col md:flex-row font-sans">
      {/* Toast Notification */}
      {actionMessage && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm font-medium">
          {actionMessage}
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-200">
          <div className="text-lg font-bold text-slate-900">TINTOZA Owner</div>
          <div className="text-xs text-slate-500 mt-0.5">{user.name} (+91 {user.phone})</div>
        </div>

        <nav className="p-4 space-y-6 flex-1 overflow-y-auto">
          {/* ACCOUNT & FINANCE */}
          <div>
            <div className="px-3 mb-2 text-xs font-bold text-slate-400">Account &amp; Finance</div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'inventory'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Boxes className="w-4 h-4 shrink-0" />
                <span>Inventory &amp; Item Count</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'expenses'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Receipt className="w-4 h-4 shrink-0" />
                <span>Expenses</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('revenue')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'revenue'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>Revenue &amp; Profit</span>
              </button>
            </div>
          </div>

          {/* BUSINESS */}
          <div>
            <div className="px-3 mb-2 text-xs font-bold text-slate-400">Business Operations</div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'orders'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Orders</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('products')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'products'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>Products</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('clients')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'clients'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Clients</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('inquiries')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'inquiries'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>Custom Enquiries</span>
              </button>
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {activeTab === 'inventory' && 'Inventory Details & Item Count Management'}
              {activeTab === 'expenses' && 'Expenses'}
              {activeTab === 'revenue' && 'Revenue & Net Profit'}
              {activeTab === 'orders' && 'Orders Management'}
              {activeTab === 'products' && 'Products List'}
              {activeTab === 'clients' && 'Clients Directory'}
              {activeTab === 'inquiries' && 'Custom Enquiries'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fetchAllData}
              className="p-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700"
              title="Refresh from Database"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {activeTab === 'products' && (
              <button
                type="button"
                onClick={() => setIsAddProductOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
            {activeTab === 'orders' && (
              <button
                type="button"
                onClick={() => setIsAddOrderOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add Order</span>
              </button>
            )}
            {activeTab === 'expenses' && (
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add Expense</span>
              </button>
            )}
          </div>
        </header>

        <div className="p-6 space-y-6 flex-1">
          {/* TAB: INVENTORY & ITEM COUNT */}
          {activeTab === 'inventory' && (
            <InventorySection
              items={inventoryItems}
              logs={inventoryLogs}
              availableCategories={availableExpenseCategories}
              onRefresh={fetchAllData}
              onNotify={showNotification}
            />
          )}

          {/* TAB: EXPENSES */}
          {activeTab === 'expenses' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Total Expenses</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {formatINR(expenses.reduce((sum, e) => sum + e.amount, 0))}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{expenses.length} entries</div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Shipping &amp; Delivery Expenses</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {formatINR(
                      expenses
                        .filter(e => e.category === ExpenseCategory.SHIPPING)
                        .reduce((s, e) => s + e.amount, 0)
                    )}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Materials &amp; Supplies</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {formatINR(
                      expenses
                        .filter(e => e.category !== ExpenseCategory.SHIPPING)
                        .reduce((s, e) => s + e.amount, 0)
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-base font-bold text-slate-900">Expense List</div>
                    <select
                      value={expenseCategoryFilter}
                      onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900"
                    >
                      <option value="all">All Categories ({expenses.length})</option>
                      {availableExpenseCategories.map((cat) => {
                        const count = expenses.filter(e => e.category === cat).length;
                        return (
                          <option key={cat} value={cat}>
                            {cat} {count > 0 ? `(${count})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsAddExpenseOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Expense</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-800">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-4">Date</th>
                        <th className="p-4">Title / Description</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Notes</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {expenses
                        .filter(exp => expenseCategoryFilter === 'all' || exp.category === expenseCategoryFilter)
                        .map(exp => (
                          <tr key={exp.id} className="hover:bg-slate-50">
                            <td className="p-4 text-slate-600 num-normal">{exp.date}</td>
                            <td className="p-4 font-medium text-slate-900">{exp.title}</td>
                            <td className="p-4">
                              <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">
                                {exp.category}
                              </span>
                            </td>
                            <td className="p-4 text-slate-600 text-xs">{exp.notes || '—'}</td>
                            <td className="p-4 font-bold text-slate-900 num-normal">
                              {formatINR(exp.amount)}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteExpense(exp.id)}
                                className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                                title="Delete Expense"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: REVENUE & NET PROFIT */}
          {activeTab === 'revenue' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Total Revenue</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {formatINR(financials.totalRevenue)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    From {financials.totalOrdersCount} orders
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Total Expenses</div>
                  <div className="text-2xl font-bold text-red-700 mt-1 num-normal">
                    {formatINR(financials.totalExpenses)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">All recorded expenses</div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Net Profit</div>
                  <div className="text-2xl font-bold text-emerald-700 mt-1 num-normal">
                    {formatINR(financials.netProfit)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 num-normal">
                    Margin: {financials.totalRevenue > 0 ? ((financials.netProfit / financials.totalRevenue) * 100).toFixed(1) : 0}%
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Average Order Amount</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {formatINR(financials.averageOrderValue)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Per order</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="text-base font-bold text-slate-900">Recent Orders Summary</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-500">No orders in database yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {orders.slice(0, 10).map(o => (
                      <div key={o.id} className="py-3 flex items-center justify-between text-sm">
                        <div>
                          <div className="font-semibold text-slate-900">{o.customerName}</div>
                          <div className="text-xs text-slate-500">
                            {o.orderNumber} • {o.shippingAddress?.city || '-'} • Status: {normalizedOrderStage(o.status)}
                          </div>
                        </div>
                        <div className="font-bold text-slate-900 num-normal">{formatINR(o.total)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">All Orders</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">{orders.length}</div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Order Placed</div>
                  <div className="text-2xl font-bold text-blue-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Order Placed').length}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Need to Order</div>
                  <div className="text-2xl font-bold text-amber-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Need to Order').length}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Delivered</div>
                  <div className="text-2xl font-bold text-emerald-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Delivered').length}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-slate-600">
                    Stages: <strong>Order Placed</strong> → <strong>Need to Order</strong> → <strong>Delivered</strong> (adds delivery expense automatically when Delivered)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'Order Placed', 'Need to Order', 'Delivered'] as const).map(stage => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setOrderStageFilter(stage)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          orderStageFilter === stage
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {stage === 'all' ? 'All' : stage}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-800">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-4">Order # &amp; Date</th>
                        <th className="p-4">Customer Details</th>
                        <th className="p-4">Items</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Order Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {orders
                        .filter(o => orderStageFilter === 'all' || normalizedOrderStage(o.status) === orderStageFilter)
                        .map(order => {
                          const stage = normalizedOrderStage(order.status);
                          return (
                            <tr key={order.id} className="hover:bg-slate-50">
                              <td className="p-4 align-top">
                                <div className="font-semibold text-slate-900 num-normal">{order.orderNumber}</div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {new Date(order.createdAt).toLocaleDateString('en-IN')}
                                </div>
                              </td>
                              <td className="p-4 align-top">
                                <div className="font-medium text-slate-900">{order.customerName}</div>
                                <div className="text-xs text-slate-600">{order.customerPhone || order.customerEmail}</div>
                                <div className="text-xs text-slate-500">
                                  {order.shippingAddress?.city || '-'}, {order.shippingAddress?.state || '-'}
                                </div>
                              </td>
                              <td className="p-4 align-top">
                                <div className="space-y-1">
                                  {order.items.map((it, idx) => (
                                    <div key={idx} className="text-xs text-slate-800 num-normal">
                                      {it.productName} — Qty: {it.quantity} ({formatINR(it.price)})
                                    </div>
                                  ))}
                                </div>
                              </td>
                              <td className="p-4 align-top font-bold text-slate-900 num-normal">
                                {formatINR(order.total)}
                              </td>
                              <td className="p-4 align-top">
                                <div className="space-y-1.5">
                                  <select
                                    value={stage}
                                    onChange={(e) => {
                                      const val = e.target.value as Order['status'];
                                      if (val === 'Delivered') {
                                        promptDeliveryStatus(order);
                                      } else {
                                        handleUpdateOrderStatus(order.id, val);
                                      }
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                      stage === 'Delivered'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                        : stage === 'Need to Order'
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-blue-50 text-blue-800 border-blue-300'
                                    }`}
                                  >
                                    <option value="Order Placed">Order Placed</option>
                                    <option value="Need to Order">Need to Order</option>
                                    <option value="Delivered">Delivered (Move to Expenses)</option>
                                  </select>
                                  {stage !== 'Delivered' ? (
                                    <button
                                      type="button"
                                      onClick={() => promptDeliveryStatus(order)}
                                      className="block text-xs text-emerald-700 hover:underline font-medium"
                                    >
                                      Mark Delivered &amp; Add Expense
                                    </button>
                                  ) : (
                                    <div className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Added to Expenses</span>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {['all', 'texture', 'thread', 'canvas'].map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                        categoryFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat === 'all' ? 'All' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-800">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-4">Item Name</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Dimensions &amp; Medium</th>
                        <th className="p-4">Price</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredProducts.map(product => (
                        <tr key={product.id} className="hover:bg-slate-50">
                          <td className="p-4 font-semibold text-slate-900">{product.name}</td>
                          <td className="p-4">{product.categoryLabel}</td>
                          <td className="p-4 text-xs text-slate-600">
                            <div>{product.dimensions}</div>
                            <div>{product.medium}</div>
                          </td>
                          <td className="p-4 font-bold text-slate-900 num-normal">
                            {formatINR(product.price)}
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" /> In Stock
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product.id, product.name)}
                              className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CLIENTS */}
          {activeTab === 'clients' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Total Clients</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">{clients.length}</div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">VIP Clients</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {clients.filter(c => c.status === 'VIP Collector').length}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <div className="text-sm text-slate-500 font-medium">Average Client Spend</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 num-normal">
                    {formatINR(clients.reduce((s, c) => s + c.lifetimeSpend, 0) / (clients.length || 1))}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-800">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-4">Name</th>
                        <th className="p-4">Phone</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">City</th>
                        <th className="p-4">Orders</th>
                        <th className="p-4">Total Spend</th>
                        <th className="p-4">Last Order</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {clients.map(client => (
                        <tr key={client.id} className="hover:bg-slate-50">
                          <td className="p-4 font-semibold text-slate-900">{client.name}</td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-slate-400" /> {client.phone || '—'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-slate-400" /> {client.email || '—'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {client.city || '—'}
                            </span>
                          </td>
                          <td className="p-4 num-normal">{client.totalOrders}</td>
                          <td className="p-4 font-bold text-slate-900 num-normal">
                            {formatINR(client.lifetimeSpend)}
                          </td>
                          <td className="p-4 text-slate-600 text-xs num-normal">{client.lastOrderDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: CUSTOM ENQUIRIES */}
          {activeTab === 'inquiries' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Custom Enquiries ({inquiries.length})</h2>
              </div>

              {inquiries.length === 0 ? (
                <p className="text-sm text-slate-500">No custom enquiries in database.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inquiries.map(inq => (
                    <div key={inq.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-sm">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{inq.name}</div>
                          <div className="text-xs text-slate-600">{inq.email} • {inq.phone}</div>
                        </div>
                        <select
                          value={inq.status}
                          onChange={(e) => handleUpdateInquiryStatus(inq.id, e.target.value as CustomOrderInquiry['status'])}
                          className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-300 bg-white"
                        >
                          <option value="New">New</option>
                          <option value="In Review">In Review</option>
                          <option value="Quoted">Quoted</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <div className="text-xs text-slate-700 grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                        <div>Type: <strong className="capitalize">{inq.artType}</strong></div>
                        <div>Size: <strong>{inq.dimensions}</strong></div>
                        <div>Room: <strong>{inq.roomType}</strong></div>
                        <div>Budget: <strong>{inq.budgetRange}</strong></div>
                      </div>
                      {inq.notes && (
                        <div className="text-xs text-slate-700 pt-1">
                          <strong>Notes:</strong> {inq.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* MODAL: ADD PRODUCT */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-xl p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <h3 className="text-lg font-bold text-slate-900">Add Product</h3>
              <button type="button" onClick={() => setIsAddProductOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="texture">Texture Art</option>
                    <option value="thread">Thread Art</option>
                    <option value="canvas">Canvas Art</option>
                    <option value="custom">Custom Category</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm num-normal"
                  />
                </div>
              </div>
              {newProductCategory === 'custom' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Custom Category *</label>
                  <input
                    type="text"
                    required
                    value={customCategoryText}
                    onChange={(e) => setCustomCategoryText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Dimensions</label>
                  <input
                    type="text"
                    value={newProductDimensions}
                    onChange={(e) => setNewProductDimensions(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Medium</label>
                  <input
                    type="text"
                    value={newProductMedium}
                    onChange={(e) => setNewProductMedium(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button type="button" onClick={() => setIsAddProductOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD ORDER */}
      {isAddOrderOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-xl p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <h3 className="text-lg font-bold text-slate-900">Add Order</h3>
              <button type="button" onClick={() => setIsAddOrderOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddOrder} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={orderCustomerName}
                    onChange={(e) => setOrderCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={orderCustomerPhone}
                    onChange={(e) => setOrderCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={orderCity}
                    onChange={(e) => setOrderCity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={orderState}
                    onChange={(e) => setOrderState(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={orderCustomerEmail}
                  onChange={(e) => setOrderCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Item / Artwork Name *</label>
                  <input
                    type="text"
                    required
                    value={orderItemName}
                    onChange={(e) => setOrderItemName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Qty *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={orderItemQty}
                    onChange={(e) => setOrderItemQty(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm num-normal"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Total Amount (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={orderTotalAmount}
                  onChange={(e) => setOrderTotalAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm num-normal"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button type="button" onClick={() => setIsAddOrderOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
                  Save Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD EXPENSE */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-xl p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <h3 className="text-lg font-bold text-slate-900">Record Expense</h3>
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  placeholder="e.g. Canvas board purchase"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-slate-700">Category *</label>
                    {expenseCategory !== '__custom__' && (
                      <button
                        type="button"
                        onClick={() => setExpenseCategory('__custom__')}
                        className="text-xs text-blue-700 underline font-medium"
                      >
                        + New
                      </button>
                    )}
                  </div>
                  <select
                    value={expenseCategory}
                    onChange={(e) => {
                      setExpenseCategory(e.target.value);
                      if (e.target.value !== '__custom__') setCustomCategoryInput('');
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  >
                    {availableExpenseCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">+ Add New Category...</option>
                  </select>

                  {expenseCategory === '__custom__' && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        required
                        value={customCategoryInput}
                        onChange={(e) => setCustomCategoryInput(e.target.value)}
                        placeholder="New category..."
                        className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = customCategoryInput.trim();
                          if (trimmed) {
                            setCustomCategories(prev => Array.from(new Set([...prev, trimmed])));
                            setExpenseCategory(trimmed);
                            setCustomCategoryInput('');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="7500"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 num-normal"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Vendor / Bill Notes</label>
                <input
                  type="text"
                  value={expenseNotes}
                  onChange={(e) => setExpenseNotes(e.target.value)}
                  placeholder="Bill number or notes"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELIVERY & RECORD EXPENSE */}
      {deliveringOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-xl p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
              <h3 className="text-lg font-bold text-slate-900">Confirm Delivery &amp; Add Expense</h3>
              <button
                type="button"
                onClick={() => setDeliveringOrder(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Number:</span>
                  <span className="font-semibold num-normal">#{deliveringOrder.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-medium">{deliveringOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Amount:</span>
                  <span className="font-bold num-normal">{formatINR(deliveringOrder.total)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Delivery / Courier Expense Amount (₹) *
                </label>
                <input
                  type="number"
                  required
                  value={deliveryCost}
                  onChange={(e) => setDeliveryCost(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-base font-bold text-slate-900 num-normal"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Courier Notes</label>
                <input
                  type="text"
                  value={deliveryVendorNotes}
                  onChange={(e) => setDeliveryVendorNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeliveringOrder(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeliveryWithExpense}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 flex items-center gap-1.5"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>Confirm Delivered</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
