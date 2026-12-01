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
import { formatINR, getPreviewImageUrl } from '@/lib/utils';
import {
  Package,
  ShoppingBag,
  Users,
  TrendingUp,
  Receipt,
  Plus,
  Trash2,
  CheckCircle2,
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
  ClipboardList,
  Eye,
  Edit2,
  ExternalLink,
  Image as ImageIcon
} from 'lucide-react';

type OwnerTab = 'inventory' | 'expenses' | 'revenue' | 'orders' | 'products' | 'clients' | 'inquiries';

export default function OwnerPortalPage() {
  const { user, authChecked, isOwner, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<OwnerTab>('inventory');

  // Data states (Supabase-backed)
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

  // Add / Edit Product modal states
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState<string>('texture');
  const [customCategoryText, setCustomCategoryText] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductOriginalPrice, setNewProductOriginalPrice] = useState('');
  const [newProductDimensions, setNewProductDimensions] = useState('24" x 36" (60 x 90 cm)');
  const [newProductMedium, setNewProductMedium] = useState('Plaster & Acrylic on Canvas');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [newProductImages, setNewProductImages] = useState<string[]>(['']);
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

  // Add Order modal states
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

  // Delivery confirmation modal
  const [deliveringOrder, setDeliveringOrder] = useState<Order | null>(null);
  const [deliveryCost, setDeliveryCost] = useState<string>('250');
  const [deliveryVendorNotes, setDeliveryVendorNotes] = useState<string>('');

  const availableExpenseCategories = useMemo(() => {
    const enumCats = Object.values(ExpenseCategory) as string[];
    const dbCats = expenses.map(e => e.category).filter(Boolean);
    return Array.from(new Set([...enumCats, ...dbCats, ...customCategories]));
  }, [expenses, customCategories]);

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

  const openAddProductModal = () => {
    setEditingProduct(null);
    setNewProductName('');
    setNewProductCategory('texture');
    setCustomCategoryText('');
    setNewProductPrice('');
    setNewProductOriginalPrice('');
    setNewProductDimensions('24" x 36" (60 x 90 cm)');
    setNewProductMedium('Plaster & Acrylic on Canvas');
    setNewProductDesc('');
    setNewProductImages(['']);
    setIsAddProductOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setNewProductName(product.name);
    const isStandard = ['texture', 'thread', 'canvas'].includes(product.category);
    setNewProductCategory(isStandard ? product.category : 'custom');
    setCustomCategoryText(isStandard ? '' : product.categoryLabel || product.category);
    setNewProductPrice(String(product.price));
    setNewProductOriginalPrice(product.originalPrice ? String(product.originalPrice) : '');
    setNewProductDimensions(product.dimensions || '');
    setNewProductMedium(product.medium || '');
    setNewProductDesc(product.description || '');
    setNewProductImages(
      product.images && product.images.length > 0 ? product.images.slice(0, 5) : ['']
    );
    setIsAddProductOpen(true);
  };

  const handleProductImageChange = (index: number, value: string) => {
    setNewProductImages(prev => prev.map((img, i) => (i === index ? value : img)));
  };

  const handleAddProductImageSlot = () => {
    if (newProductImages.length >= 5) return;
    setNewProductImages(prev => [...prev, '']);
  };

  const handleRemoveProductImageSlot = (index: number) => {
    if (newProductImages.length === 1) {
      setNewProductImages(['']);
      return;
    }
    setNewProductImages(prev => prev.filter((_, i) => i !== index));
  };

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

    const cleanedImages = newProductImages.map(u => u.trim()).filter(Boolean).slice(0, 5);

    try {
      if (editingProduct) {
        const res = await fetch('/api/owner/products', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingProduct.id,
            name: newProductName,
            category: catKey,
            categoryLabel: catLabel,
            price: Number(newProductPrice),
            originalPrice: newProductOriginalPrice ? Number(newProductOriginalPrice) : undefined,
            dimensions: newProductDimensions,
            medium: newProductMedium,
            images: cleanedImages,
            description: newProductDesc.trim()
          })
        });
        const data = await res.json();
        if (data.success) {
          showNotification(`Updated product "${newProductName}"`);
          setIsAddProductOpen(false);
          setEditingProduct(null);
          fetchAllData();
        } else {
          alert(data.error || 'Failed to update product');
        }
      } else {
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
            images: cleanedImages,
            description: newProductDesc.trim()
          })
        });

        const data = await res.json();
        if (data.success) {
          showNotification(`Added item "${newProductName}"`);
          setIsAddProductOpen(false);
          setNewProductName('');
          setNewProductPrice('');
          setNewProductOriginalPrice('');
          setNewProductDesc('');
          setNewProductImages(['']);
          fetchAllData();
        } else {
          alert(data.error || 'Failed to add item');
        }
      }
    } catch {
      alert('Error saving product');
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
      <div className="min-h-screen bg-[#F8F1E6] flex items-center justify-center p-6 text-sm text-[#4B2E1E] font-sans">
        Loading...
      </div>
    );
  }

  if (!user || !isOwner) {
    return <OwnerLogin />;
  }

  return (
    <div className="min-h-screen bg-[#F8F1E6] text-[#4B2E1E] flex flex-col md:flex-row font-sans">
      {/* Toast Notification */}
      {actionMessage && (
        <div className="fixed top-4 right-4 z-50 bg-[#4B2E1E] text-[#F8F1E6] px-4 py-3 rounded-xl shadow-lg border border-[#D4AF7A] text-sm font-medium">
          {actionMessage}
        </div>
      )}

      {/* SIDEBAR - BROWN THEME + LOGO */}
      <aside className="w-full md:w-64 bg-[#F2EAE0] border-r border-[#DEC49E] flex flex-col shrink-0">
        <div className="p-5 border-b border-[#DEC49E] flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-white p-1.5 border border-[#DEC49E] shrink-0 flex items-center justify-center shadow-sm">
            <img
              src="/images/logo/logo.png"
              alt="TINTOZA Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-[#4B2E1E] truncate">TINTOZA Owner</div>
            <div className="text-xs text-[#8C6F54] truncate">+91 {user.phone}</div>
          </div>
        </div>

        <nav className="p-4 space-y-6 flex-1 overflow-y-auto">
          {/* ACCOUNT & FINANCE */}
          <div>
            <div className="px-3 mb-2 text-xs font-bold text-[#8C6F54]">Account &amp; Finance</div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'inventory'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <Boxes className={`w-4 h-4 shrink-0 ${activeTab === 'inventory' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Inventory &amp; Item Count</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'expenses'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <Receipt className={`w-4 h-4 shrink-0 ${activeTab === 'expenses' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Expenses</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('revenue')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'revenue'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <TrendingUp className={`w-4 h-4 shrink-0 ${activeTab === 'revenue' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Revenue &amp; Profit</span>
              </button>
            </div>
          </div>

          {/* BUSINESS OPERATIONS */}
          <div>
            <div className="px-3 mb-2 text-xs font-bold text-[#8C6F54]">Business Operations</div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'orders'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <ShoppingBag className={`w-4 h-4 shrink-0 ${activeTab === 'orders' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Orders</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('products')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'products'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <Package className={`w-4 h-4 shrink-0 ${activeTab === 'products' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Products</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('clients')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'clients'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <Users className={`w-4 h-4 shrink-0 ${activeTab === 'clients' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Clients</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('inquiries')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === 'inquiries'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6] font-semibold shadow-sm'
                    : 'text-[#4B2E1E] hover:bg-white/80'
                }`}
              >
                <ClipboardList className={`w-4 h-4 shrink-0 ${activeTab === 'inquiries' ? 'text-[#D4AF7A]' : 'text-[#8C6F54]'}`} />
                <span>Custom Enquiries</span>
              </button>
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-[#DEC49E]">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-[#DEC49E] text-sm font-semibold text-[#4B2E1E] hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white/90 border-b border-[#DEC49E] px-6 flex items-center justify-between sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-bold text-[#4B2E1E]">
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
              className="p-2 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] hover:bg-[#E6D5C1] text-[#4B2E1E]"
              title="Refresh from Database"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {activeTab === 'products' && (
              <button
                type="button"
                onClick={openAddProductModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
              >
                <Plus className="w-4 h-4 text-[#D4AF7A]" />
                <span>Add Product</span>
              </button>
            )}
            {activeTab === 'orders' && (
              <button
                type="button"
                onClick={() => setIsAddOrderOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
              >
                <Plus className="w-4 h-4 text-[#D4AF7A]" />
                <span>Add Order</span>
              </button>
            )}
            {activeTab === 'expenses' && (
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
              >
                <Plus className="w-4 h-4 text-[#D4AF7A]" />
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
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Total Expenses</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(expenses.reduce((sum, e) => sum + e.amount, 0))}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">{expenses.length} entries</div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Shipping &amp; Delivery Expenses</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(
                      expenses
                        .filter(e => e.category === ExpenseCategory.SHIPPING)
                        .reduce((s, e) => s + e.amount, 0)
                    )}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Materials &amp; Supplies</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(
                      expenses
                        .filter(e => e.category !== ExpenseCategory.SHIPPING)
                        .reduce((s, e) => s + e.amount, 0)
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#DEC49E] overflow-hidden shadow-sm">
                <div className="p-4 border-b border-[#E6D5C1] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-base font-bold text-[#4B2E1E]">Expense List</div>
                    <select
                      value={expenseCategoryFilter}
                      onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#DEC49E] text-sm text-[#4B2E1E]"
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
                  >
                    <Plus className="w-4 h-4 text-[#D4AF7A]" />
                    <span>Add Expense</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-[#4B2E1E]">
                    <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
                      <tr>
                        <th className="p-4">Date</th>
                        <th className="p-4">Title / Description</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Notes</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D5C1]/70">
                      {expenses
                        .filter(exp => expenseCategoryFilter === 'all' || exp.category === expenseCategoryFilter)
                        .map(exp => (
                          <tr key={exp.id} className="hover:bg-[#FAF6F0]/70">
                            <td className="p-4 text-[#8C6F54] num-normal">{exp.date}</td>
                            <td className="p-4 font-semibold text-[#4B2E1E]">{exp.title}</td>
                            <td className="p-4">
                              <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]">
                                {exp.category}
                              </span>
                            </td>
                            <td className="p-4 text-[#8C6F54] text-xs">{exp.notes || '—'}</td>
                            <td className="p-4 font-bold text-[#4B2E1E] num-normal">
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
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Total Revenue</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(financials.totalRevenue)}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">
                    From {financials.totalOrdersCount} orders
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Total Expenses</div>
                  <div className="text-2xl font-bold text-red-700 mt-1 num-normal">
                    {formatINR(financials.totalExpenses)}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">All recorded expenses</div>
                </div>

                <div className="p-5 rounded-xl bg-[#FAF6F0] border-2 border-[#D4AF7A] shadow-sm">
                  <div className="text-sm text-[#4B2E1E] font-semibold">Net Profit</div>
                  <div className="text-2xl font-bold text-emerald-800 mt-1 num-normal">
                    {formatINR(financials.netProfit)}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1 num-normal">
                    Margin: {financials.totalRevenue > 0 ? ((financials.netProfit / financials.totalRevenue) * 100).toFixed(1) : 0}%
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Average Order Amount</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(financials.averageOrderValue)}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">Per order</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-[#DEC49E] shadow-sm space-y-3">
                <h2 className="text-base font-bold text-[#4B2E1E]">Recent Orders Summary</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#8C6F54]">No orders in database yet.</p>
                ) : (
                  <div className="divide-y divide-[#E6D5C1]">
                    {orders.slice(0, 10).map(o => (
                      <div key={o.id} className="py-3 flex items-center justify-between text-sm">
                        <div>
                          <div className="font-semibold text-[#4B2E1E]">{o.customerName}</div>
                          <div className="text-xs text-[#8C6F54]">
                            {o.orderNumber} • {o.shippingAddress?.city || '-'} • Status: {normalizedOrderStage(o.status)}
                          </div>
                        </div>
                        <div className="font-bold text-[#4B2E1E] num-normal">{formatINR(o.total)}</div>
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
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">All Orders</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">{orders.length}</div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Order Placed</div>
                  <div className="text-2xl font-bold text-blue-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Order Placed').length}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Need to Order</div>
                  <div className="text-2xl font-bold text-amber-800 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Need to Order').length}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Delivered</div>
                  <div className="text-2xl font-bold text-emerald-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Delivered').length}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#DEC49E] overflow-hidden shadow-sm">
                <div className="p-4 border-b border-[#E6D5C1] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-[#8C6F54]">
                    Stages: <strong className="text-[#4B2E1E]">Order Placed</strong> → <strong className="text-[#4B2E1E]">Need to Order</strong> → <strong className="text-[#4B2E1E]">Delivered</strong> (adds delivery expense automatically when Delivered)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'Order Placed', 'Need to Order', 'Delivered'] as const).map(stage => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setOrderStageFilter(stage)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          orderStageFilter === stage
                            ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                            : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E] hover:bg-[#E6D5C1]'
                        }`}
                      >
                        {stage === 'all' ? 'All' : stage}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-[#4B2E1E]">
                    <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
                      <tr>
                        <th className="p-4">Order # &amp; Date</th>
                        <th className="p-4">Customer Details</th>
                        <th className="p-4">Items</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Order Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D5C1]/70">
                      {orders
                        .filter(o => orderStageFilter === 'all' || normalizedOrderStage(o.status) === orderStageFilter)
                        .map(order => {
                          const stage = normalizedOrderStage(order.status);
                          return (
                            <tr key={order.id} className="hover:bg-[#FAF6F0]/70">
                              <td className="p-4 align-top">
                                <div className="font-semibold text-[#4B2E1E] num-normal">{order.orderNumber}</div>
                                <div className="text-xs text-[#8C6F54] mt-0.5">
                                  {new Date(order.createdAt).toLocaleDateString('en-IN')}
                                </div>
                              </td>
                              <td className="p-4 align-top">
                                <div className="font-semibold text-[#4B2E1E]">{order.customerName}</div>
                                <div className="text-xs text-[#8C6F54]">{order.customerPhone || order.customerEmail}</div>
                                <div className="text-xs text-[#8C6F54]">
                                  {order.shippingAddress?.city || '-'}, {order.shippingAddress?.state || '-'}
                                </div>
                              </td>
                              <td className="p-4 align-top">
                                <div className="space-y-1">
                                  {order.items.map((it, idx) => (
                                    <div key={idx} className="text-xs text-[#4B2E1E] num-normal">
                                      {it.productName} — Qty: {it.quantity} ({formatINR(it.price)})
                                    </div>
                                  ))}
                                </div>
                              </td>
                              <td className="p-4 align-top font-bold text-[#4B2E1E] num-normal">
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
              <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-white p-4 rounded-xl border border-[#DEC49E] shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#8C6F54] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#DEC49E] text-sm text-[#4B2E1E]"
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
                          ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                          : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E] hover:bg-[#E6D5C1]'
                      }`}
                    >
                      {cat === 'all' ? 'All' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#DEC49E] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-[#4B2E1E]">
                    <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
                      <tr>
                        <th className="p-4">Images</th>
                        <th className="p-4">Item Name &amp; Description</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Dimensions &amp; Medium</th>
                        <th className="p-4">Price</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D5C1]/70">
                      {filteredProducts.map(product => (
                        <tr key={product.id} className="hover:bg-[#FAF6F0]/70">
                          <td className="p-4 align-top">
                            {product.images && product.images.length > 0 ? (
                              <div className="flex items-center gap-2">
                                <img
                                  src={getPreviewImageUrl(product.images[0])}
                                  alt={product.name}
                                  className="w-12 h-12 rounded-lg object-cover border border-[#DEC49E] bg-[#FAF6F0]"
                                />
                                <span className="text-xs font-medium text-[#8C6F54] num-normal">
                                  {product.images.length} / 5
                                </span>
                              </div>
                            ) : (
                              <div className="w-12 h-12 rounded-lg border border-dashed border-[#DEC49E] bg-[#FAF6F0] flex items-center justify-center text-[#8C6F54]">
                                <ImageIcon className="w-4 h-4" />
                              </div>
                            )}
                          </td>
                          <td className="p-4 align-top">
                            <div className="font-semibold text-[#4B2E1E]">{product.name}</div>
                            {product.description && (
                              <div className="text-xs text-[#8C6F54] mt-1 max-w-xs line-clamp-2">
                                {product.description}
                              </div>
                            )}
                          </td>
                          <td className="p-4 align-top">{product.categoryLabel}</td>
                          <td className="p-4 align-top text-xs text-[#8C6F54]">
                            <div>{product.dimensions}</div>
                            <div>{product.medium}</div>
                          </td>
                          <td className="p-4 align-top font-bold text-[#4B2E1E] num-normal">
                            {formatINR(product.price)}
                          </td>
                          <td className="p-4 align-top">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" /> In Stock
                            </span>
                          </td>
                          <td className="p-4 align-top text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingProduct(product)}
                                className="p-1.5 rounded-md text-[#4B2E1E] hover:bg-[#E6D5C1]/60"
                                title="View Description & Image URLs"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditProductModal(product)}
                                className="p-1.5 rounded-md text-[#4B2E1E] hover:bg-[#E6D5C1]/60"
                                title="Edit Product"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product.id, product.name)}
                                className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                                title="Delete Product"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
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
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Total Clients</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">{clients.length}</div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">VIP Clients</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {clients.filter(c => c.status === 'VIP Collector').length}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Average Client Spend</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(clients.reduce((s, c) => s + c.lifetimeSpend, 0) / (clients.length || 1))}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#DEC49E] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-[#4B2E1E]">
                    <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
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
                    <tbody className="divide-y divide-[#E6D5C1]/70">
                      {clients.map(client => (
                        <tr key={client.id} className="hover:bg-[#FAF6F0]/70">
                          <td className="p-4 font-semibold text-[#4B2E1E]">{client.name}</td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-[#8C6F54]" /> {client.phone || '—'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-[#8C6F54]" /> {client.email || '—'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#8C6F54]" /> {client.city || '—'}
                            </span>
                          </td>
                          <td className="p-4 num-normal">{client.totalOrders}</td>
                          <td className="p-4 font-bold text-[#4B2E1E] num-normal">
                            {formatINR(client.lifetimeSpend)}
                          </td>
                          <td className="p-4 text-[#8C6F54] text-xs num-normal">{client.lastOrderDate}</td>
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
            <div className="bg-white rounded-xl border border-[#DEC49E] p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#4B2E1E]">Custom Enquiries ({inquiries.length})</h2>
              </div>

              {inquiries.length === 0 ? (
                <p className="text-sm text-[#8C6F54]">No custom enquiries in database.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inquiries.map(inq => (
                    <div key={inq.id} className="p-4 rounded-xl bg-[#FAF6F0] border border-[#DEC49E] space-y-2 text-sm">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-[#4B2E1E]">{inq.name}</div>
                          <div className="text-xs text-[#8C6F54]">{inq.email} • {inq.phone}</div>
                        </div>
                        <select
                          value={inq.status}
                          onChange={(e) => handleUpdateInquiryStatus(inq.id, e.target.value as CustomOrderInquiry['status'])}
                          className="px-2.5 py-1 rounded-md text-xs font-medium border border-[#DEC49E] bg-white text-[#4B2E1E]"
                        >
                          <option value="New">New</option>
                          <option value="In Review">In Review</option>
                          <option value="Quoted">Quoted</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <div className="text-xs text-[#4B2E1E] grid grid-cols-2 gap-2 pt-2 border-t border-[#E6D5C1]">
                        <div>Type: <strong className="capitalize">{inq.artType}</strong></div>
                        <div>Size: <strong>{inq.dimensions}</strong></div>
                        <div>Room: <strong>{inq.roomType}</strong></div>
                        <div>Budget: <strong>{inq.budgetRange}</strong></div>
                      </div>
                      {inq.notes && (
                        <div className="text-xs text-[#4B2E1E] pt-1">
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

      {/* MODAL: ADD / EDIT PRODUCT */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white rounded-2xl p-6 shadow-xl border border-[#DEC49E] my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-5">
              <h3 className="text-lg font-bold text-[#4B2E1E]">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddProductOpen(false);
                  setEditingProduct(null);
                }}
                className="p-1.5 rounded-lg hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="Enter product name"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Category *</label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  >
                    <option value="texture">Texture Art</option>
                    <option value="thread">Thread Art</option>
                    <option value="canvas">Canvas Art</option>
                    <option value="custom">Custom Category</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    placeholder="e.g. 12500"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
              </div>
              {newProductCategory === 'custom' && (
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Custom Category *</label>
                  <input
                    type="text"
                    required
                    value={customCategoryText}
                    onChange={(e) => setCustomCategoryText(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Dimensions</label>
                  <input
                    type="text"
                    value={newProductDimensions}
                    onChange={(e) => setNewProductDimensions(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Medium</label>
                  <input
                    type="text"
                    value={newProductMedium}
                    onChange={(e) => setNewProductMedium(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newProductDesc}
                  onChange={(e) => setNewProductDesc(e.target.value)}
                  placeholder="Enter product description, details, finish, or notes..."
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              {/* Image URLs (Google Drive or Direct Links - Max 5) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-[#4B2E1E]">
                    Image URLs (Google Drive / Image Link — Max 5)
                  </label>
                  <span className="text-xs font-medium text-[#8C6F54] num-normal">
                    {newProductImages.filter(u => u.trim()).length} / 5 URLs added
                  </span>
                </div>

                <div className="space-y-2">
                  {newProductImages.map((url, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      {url.trim() ? (
                        <img
                          src={getPreviewImageUrl(url)}
                          alt={`Preview ${idx + 1}`}
                          className="w-10 h-10 rounded-lg object-cover border border-[#DEC49E] bg-[#FAF6F0] shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg border border-dashed border-[#DEC49E] bg-[#FAF6F0] flex items-center justify-center text-[#8C6F54] text-xs font-semibold shrink-0">
                          {idx + 1}
                        </div>
                      )}
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => handleProductImageChange(idx, e.target.value)}
                        placeholder={`Paste Google Drive or image URL #${idx + 1}`}
                        className="flex-1 px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveProductImageSlot(idx)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                        title="Remove image URL"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {newProductImages.length < 5 && (
                  <button
                    type="button"
                    onClick={handleAddProductImageSlot}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-xs font-semibold text-[#4B2E1E] hover:bg-[#E6D5C1]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Image URL ({newProductImages.length}/5)</span>
                  </button>
                )}
                <p className="text-xs text-[#8C6F54]">
                  Supports Google Drive share links (make sure link access is set to &ldquo;Anyone with the link&rdquo;).
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D5C1]">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddProductOpen(false);
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm text-[#4B2E1E]"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]">
                  {editingProduct ? 'Update Product' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW PRODUCT DETAIL (DESCRIPTION + MAX 5 IMAGES) */}
      {viewingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-2xl p-6 shadow-xl border border-[#DEC49E] my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#4B2E1E]">{viewingProduct.name}</h3>
                <p className="text-sm text-[#8C6F54]">{viewingProduct.categoryLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#FAF6F0] border border-[#DEC49E]">
                <div>
                  <div className="text-xs text-[#8C6F54]">Price</div>
                  <div className="font-bold text-[#4B2E1E] num-normal">{formatINR(viewingProduct.price)}</div>
                </div>
                <div>
                  <div className="text-xs text-[#8C6F54]">Dimensions</div>
                  <div className="font-medium text-[#4B2E1E]">{viewingProduct.dimensions || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-[#8C6F54]">Medium</div>
                  <div className="font-medium text-[#4B2E1E]">{viewingProduct.medium || '—'}</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#8C6F54] mb-1">Description</div>
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEC49E] text-[#4B2E1E] whitespace-pre-wrap">
                  {viewingProduct.description || 'No description added.'}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#8C6F54] mb-2">
                  Product Images ({viewingProduct.images?.length || 0} / 5)
                </div>
                {!viewingProduct.images || viewingProduct.images.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#DEC49E] text-sm text-[#8C6F54]">
                    No image URLs added.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {viewingProduct.images.slice(0, 5).map((imgUrl, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl border border-[#DEC49E] bg-[#FAF6F0] flex items-center gap-3">
                        <img
                          src={getPreviewImageUrl(imgUrl)}
                          alt={`${viewingProduct.name} ${idx + 1}`}
                          className="w-16 h-16 rounded-lg object-cover border border-[#DEC49E] bg-white shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#4B2E1E]">Image #{idx + 1}</div>
                          <a
                            href={imgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[#4B2E1E] underline break-all inline-flex items-center gap-1 mt-0.5 hover:text-[#8C6F54]"
                          >
                            <span className="truncate max-w-[180px]">{imgUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 mt-5 border-t border-[#E6D5C1]">
              <button
                type="button"
                onClick={() => {
                  const p = viewingProduct;
                  setViewingProduct(null);
                  openEditProductModal(p);
                }}
                className="px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
              >
                Edit Product
              </button>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm text-[#4B2E1E]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD ORDER */}
      {isAddOrderOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-xl border border-[#DEC49E] my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-5">
              <h3 className="text-lg font-bold text-[#4B2E1E]">Add Order</h3>
              <button type="button" onClick={() => setIsAddOrderOpen(false)} className="p-1.5 rounded-lg hover:bg-[#FAF6F0]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddOrder} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={orderCustomerName}
                    onChange={(e) => setOrderCustomerName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Phone</label>
                  <input
                    type="text"
                    value={orderCustomerPhone}
                    onChange={(e) => setOrderCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">City</label>
                  <input
                    type="text"
                    value={orderCity}
                    onChange={(e) => setOrderCity(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">State</label>
                  <input
                    type="text"
                    value={orderState}
                    onChange={(e) => setOrderState(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={orderCustomerEmail}
                  onChange={(e) => setOrderCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Item / Artwork Name *</label>
                  <input
                    type="text"
                    required
                    value={orderItemName}
                    onChange={(e) => setOrderItemName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Qty *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={orderItemQty}
                    onChange={(e) => setOrderItemQty(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Total Amount (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={orderTotalAmount}
                  onChange={(e) => setOrderTotalAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D5C1]">
                <button type="button" onClick={() => setIsAddOrderOpen(false)} className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm text-[#4B2E1E]">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]">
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
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-xl border border-[#DEC49E]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-5">
              <h3 className="text-lg font-bold text-[#4B2E1E]">Record Expense</h3>
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(false)}
                className="p-1.5 rounded-lg text-[#4B2E1E] hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  placeholder="e.g. Canvas board purchase"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-[#4B2E1E]">Category *</label>
                    {expenseCategory !== '__custom__' && (
                      <button
                        type="button"
                        onClick={() => setExpenseCategory('__custom__')}
                        className="text-xs text-[#4B2E1E] underline font-semibold"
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
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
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
                        className="flex-1 px-2.5 py-1.5 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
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
                        className="px-3 py-1.5 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="7500"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Date</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Vendor / Bill Notes</label>
                <input
                  type="text"
                  value={expenseNotes}
                  onChange={(e) => setExpenseNotes(e.target.value)}
                  placeholder="Bill number or notes"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D5C1]">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm font-medium text-[#4B2E1E] hover:bg-[#FAF6F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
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
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl border border-[#DEC49E]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-4">
              <h3 className="text-lg font-bold text-[#4B2E1E]">Confirm Delivery &amp; Add Expense</h3>
              <button
                type="button"
                onClick={() => setDeliveringOrder(null)}
                className="p-1.5 rounded-lg text-[#4B2E1E] hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#DEC49E] text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#8C6F54]">Order Number:</span>
                  <span className="font-semibold num-normal">#{deliveringOrder.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C6F54]">Customer:</span>
                  <span className="font-medium">{deliveringOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C6F54]">Order Amount:</span>
                  <span className="font-bold num-normal">{formatINR(deliveringOrder.total)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">
                  Delivery / Courier Expense Amount (₹) *
                </label>
                <input
                  type="number"
                  required
                  value={deliveryCost}
                  onChange={(e) => setDeliveryCost(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-base font-bold text-[#4B2E1E] num-normal"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Courier Notes</label>
                <input
                  type="text"
                  value={deliveryVendorNotes}
                  onChange={(e) => setDeliveryVendorNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D5C1]">
                <button
                  type="button"
                  onClick={() => setDeliveringOrder(null)}
                  className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm font-medium text-[#4B2E1E]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeliveryWithExpense}
                  className="px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216] flex items-center gap-1.5"
                >
                  <PackageCheck className="w-4 h-4 text-[#D4AF7A]" />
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
