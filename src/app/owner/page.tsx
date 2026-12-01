'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import OwnerLogin from '@/components/OwnerLogin';
import InventorySection from '@/components/InventorySection';
import { BrandLogo } from '@/components/BrandLogo';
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
import { ownerService } from '@/lib/owner-service';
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
  Image as ImageIcon,
  LayoutGrid,
  Table as TableIcon,
  Copy,
  Minus,
  Menu
} from 'lucide-react';

type OwnerTab = 'inventory' | 'expenses' | 'revenue' | 'orders' | 'products' | 'clients' | 'inquiries';

export default function OwnerPortalPage() {
  const { user, authChecked, isOwner, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<OwnerTab>('inventory');
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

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

  // Add / Edit / Reuse Product modal states
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [reusingFromName, setReusingFromName] = useState<string | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [newProductCode, setNewProductCode] = useState('');
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState<string>('texture');
  const [customCategoryText, setCustomCategoryText] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductPriceQty, setNewProductPriceQty] = useState('');
  const [newProductOriginalPrice, setNewProductOriginalPrice] = useState('');
  const [newProductStockCount, setNewProductStockCount] = useState('');
  const [newProductDimensions, setNewProductDimensions] = useState('24" x 36" (60 x 90 cm)');
  const [newProductMedium, setNewProductMedium] = useState('Plaster & Acrylic on Canvas');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [newProductImages, setNewProductImages] = useState<string[]>(['']);
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [productViewStyle, setProductViewStyle] = useState<'table' | 'card'>('table');
  const [cardImageIndexes, setCardImageIndexes] = useState<Record<string, number>>({});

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
      const [invData, prodList, ordList, cliList, inqList, expList] = await Promise.all([
        ownerService.getInventory(),
        ownerService.getProducts(),
        ownerService.getOrders(),
        ownerService.getClients(),
        ownerService.getInquiries(),
        ownerService.getExpenses()
      ]);

      setInventoryItems(invData.items || []);
      setInventoryLogs(invData.logs || []);
      setProducts(prodList || []);
      setOrders(ordList || []);
      setClients(cliList || []);
      setInquiries(inqList || []);
      setExpenses(expList || []);

      const totalRevenue = ordList.reduce((sum, ord) => sum + (ord.total || 0), 0);
      const totalExpenses = expList.reduce((sum, exp) => sum + (exp.amount || 0), 0);
      const totalOrdersCount = ordList.length;
      setFinancials({
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        totalOrdersCount,
        averageOrderValue: totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0
      });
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
    setReusingFromName(null);
    setNewProductCode('');
    setNewProductName('');
    setNewProductCategory('texture');
    setCustomCategoryText('');
    setNewProductPrice('');
    setNewProductPriceQty('');
    setNewProductOriginalPrice('');
    setNewProductStockCount('');
    setNewProductDimensions('24" x 36" (60 x 90 cm)');
    setNewProductMedium('Plaster & Acrylic on Canvas');
    setNewProductDesc('');
    setNewProductImages(['']);
    setIsAddProductOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setReusingFromName(null);
    setNewProductCode(product.productCode || '');
    setNewProductName(product.name);
    const isStandard = ['texture', 'thread', 'canvas'].includes(product.category);
    setNewProductCategory(isStandard ? product.category : 'custom');
    setCustomCategoryText(isStandard ? '' : product.categoryLabel || product.category);
    setNewProductPrice(String(product.price));
    setNewProductPriceQty(String(product.priceQty ?? 1));
    setNewProductOriginalPrice(product.originalPrice ? String(product.originalPrice) : '');
    setNewProductStockCount(
      product.stockCount !== undefined && product.stockCount !== null ? String(product.stockCount) : ''
    );
    setNewProductDimensions(product.dimensions || '');
    setNewProductMedium(product.medium || '');
    setNewProductDesc(product.description || '');
    setNewProductImages(
      product.images && product.images.length > 0 ? product.images.slice(0, 5) : ['']
    );
    setIsAddProductOpen(true);
  };

  const openReuseProductModal = (product: Product) => {
    setEditingProduct(null);
    setReusingFromName(product.name);
    setNewProductCode(product.productCode ? `${product.productCode}-2` : '');
    setNewProductName(product.name);
    const isStandard = ['texture', 'thread', 'canvas'].includes(product.category);
    setNewProductCategory(isStandard ? product.category : 'custom');
    setCustomCategoryText(isStandard ? '' : product.categoryLabel || product.category);
    setNewProductPrice(String(product.price));
    setNewProductPriceQty(String(product.priceQty ?? 1));
    setNewProductOriginalPrice(product.originalPrice ? String(product.originalPrice) : '');
    setNewProductStockCount(
      product.stockCount !== undefined && product.stockCount !== null ? String(product.stockCount) : ''
    );
    setNewProductDimensions(product.dimensions || '');
    setNewProductMedium(product.medium || '');
    setNewProductDesc(product.description || '');
    setNewProductImages(
      product.images && product.images.length > 0 ? product.images.slice(0, 5) : ['']
    );
    setIsAddProductOpen(true);
  };

  const handleUpdateProductStock = async (product: Product, delta: number) => {
    const current = product.stockCount || 0;
    const nextCount = Math.max(0, current + delta);
    if (nextCount === current) return;
    try {
      const updated = await ownerService.updateProduct(product.id, { stockCount: nextCount });
      setProducts(prev => prev.map(p => (p.id === product.id ? updated : p)));
      showNotification(`"${product.name}" available count updated to ${nextCount}`);
    } catch (err: any) {
      alert(err?.message || 'Error updating product count');
    }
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
    if (!newProductName.trim() || !newProductPrice || Number(newProductPrice) <= 0) {
      alert('Please enter product title and price');
      return;
    }
    if (!newProductPriceQty || Number(newProductPriceQty) < 1) {
      alert('Please enter Qty for the entered price (e.g. 1)');
      return;
    }
    if (!newProductDesc.trim()) {
      alert('Please enter a product description so customers can view item details clearly');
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
    const parsedPriceQty = Math.max(1, Math.round(Number(newProductPriceQty)));
    const parsedStock =
      newProductStockCount.trim() !== '' && !Number.isNaN(Number(newProductStockCount))
        ? Math.max(0, Math.round(Number(newProductStockCount)))
        : null;

    try {
      if (editingProduct) {
        await ownerService.updateProduct(editingProduct.id, {
          productCode: newProductCode.trim(),
          name: newProductName,
          category: catKey,
          categoryLabel: catLabel,
          price: Number(newProductPrice),
          priceQty: parsedPriceQty,
          originalPrice: newProductOriginalPrice ? Number(newProductOriginalPrice) : undefined,
          stockCount: parsedStock,
          dimensions: newProductDimensions,
          medium: newProductMedium,
          images: cleanedImages,
          description: newProductDesc.trim()
        });
        showNotification(`Updated product "${newProductName}"`);
        setIsAddProductOpen(false);
        setEditingProduct(null);
        setReusingFromName(null);
        fetchAllData();
      } else {
        await ownerService.addProduct({
          productCode: newProductCode.trim(),
          name: newProductName,
          category: catKey,
          categoryLabel: catLabel,
          price: Number(newProductPrice),
          priceQty: parsedPriceQty,
          originalPrice: newProductOriginalPrice ? Number(newProductOriginalPrice) : undefined,
          stockCount: parsedStock,
          dimensions: newProductDimensions,
          medium: newProductMedium,
          images: cleanedImages,
          description: newProductDesc.trim()
        });
        showNotification(`Added item "${newProductName}"`);
        setIsAddProductOpen(false);
        setReusingFromName(null);
        setNewProductCode('');
        setNewProductName('');
        setNewProductPrice('');
        setNewProductPriceQty('');
        setNewProductOriginalPrice('');
        setNewProductStockCount('');
        setNewProductDesc('');
        setNewProductImages(['']);
        fetchAllData();
      }
    } catch (err: any) {
      alert(err?.message || 'Error saving product');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" from catalog?`)) return;
    try {
      await ownerService.deleteProduct(id);
      showNotification(`Item "${name}" deleted`);
      setProducts(prev => prev.filter(p => p.id !== id));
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
      const order = await ownerService.createOrder({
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
        total: totalNum,
        status: 'Order Placed'
      });
      showNotification(`Order #${order.orderNumber || ''} added`);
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
    } catch (err: any) {
      alert(err?.message || 'Error adding order');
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
      await ownerService.updateOrderStatus(orderId, status);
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
          const addedExp = await ownerService.addExpense({
            title: `Order Delivery: #${orderNum} (${patronName})`,
            category: ExpenseCategory.SHIPPING,
            amount: Number(finalCost),
            date: new Date().toISOString().split('T')[0],
            notes: vendorNotes || `Delivery expense for order #${orderNum}`
          });
          setExpenses(prev => [addedExp, ...prev]);
          showNotification(`Order #${orderNum} marked Delivered and ${formatINR(finalCost)} added to Expenses`);
          fetchAllData();
          return;
        } catch (e) {
          console.error('Failed to auto-record delivery expense:', e);
        }
      }

      showNotification(`Order updated to ${status}`);
    } catch {
      alert('Failed to update order status');
    }
  };

  const handleUpdateInquiryStatus = async (inquiryId: string, status: CustomOrderInquiry['status']) => {
    try {
      await ownerService.updateInquiryStatus(inquiryId, status);
      showNotification(`Enquiry updated to ${status}`);
      setInquiries(prev => prev.map(i => (i.id === inquiryId ? { ...i, status } : i)));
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
      await ownerService.addExpense({
        title: expenseTitle,
        category: finalCategory,
        amount: Number(expenseAmount),
        date: expenseDate,
        notes: expenseNotes
      });
      showNotification(`Expense of ${formatINR(Number(expenseAmount))} saved`);
      setIsAddExpenseOpen(false);
      setExpenseTitle('');
      setExpenseAmount('');
      setExpenseNotes('');
      setCustomCategoryInput('');
      setCustomCategories(prev => Array.from(new Set([...prev, finalCategory])));
      setExpenseCategory(finalCategory);
      fetchAllData();
    } catch (err: any) {
      alert(err?.message || 'Error saving expense');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Delete this expense entry?')) return;
    try {
      await ownerService.deleteExpense(id);
      showNotification('Expense deleted');
      setExpenses(prev => prev.filter(e => e.id !== id));
      fetchAllData();
    } catch {
      alert('Failed to delete expense');
    }
  };

  const filteredProducts = products.filter(p => {
    const q = productSearch.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.categoryLabel.toLowerCase().includes(q) ||
      (p.productCode || '').toLowerCase().includes(q);
    const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const filteredExpenses = expenses.filter(
    exp => expenseCategoryFilter === 'all' || exp.category === expenseCategoryFilter
  );

  const normalizedOrderStage = (status: Order['status']): 'Order Placed' | 'Need to Order' | 'Delivered' => {
    if (status === 'Delivered') return 'Delivered';
    if (status === 'Need to Order' || status === 'Crafting' || status === 'Shipped') return 'Need to Order';
    return 'Order Placed';
  };

  const filteredOrders = orders.filter(
    o => orderStageFilter === 'all' || normalizedOrderStage(o.status) === orderStageFilter
  );

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F8F1E6] flex items-center justify-center p-6 text-sm text-[#4B2E1E] font-sans">
        Loading...
      </div>
    );
  }

  // Strictly block logged-in customers from accessing Owner view
  if (user && user.role === 'customer') {
    return (
      <div className="min-h-screen bg-[#F8F1E6] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-[#DEC49E] p-6 text-center space-y-4">
          <BrandLogo size="lg" className="mx-auto" />
          <h1 className="text-xl font-bold text-[#4B2E1E]">Owner Access Only</h1>
          <p className="text-sm text-[#8C6F54]">
            Customer accounts cannot access the Owner Management Portal.
          </p>
          <a
            href="/"
            className="inline-block w-full py-2.5 px-4 bg-[#4B2E1E] text-[#F8F1E6] rounded-xl text-sm font-semibold hover:bg-[#382216]"
          >
            Return to Shopping Page
          </a>
        </div>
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

      {/* SIDEBAR - DESKTOP ONLY (BROWN THEME + LOGO) */}
      <aside className="hidden md:flex md:w-64 bg-[#F2EAE0] border-r border-[#DEC49E] flex-col shrink-0">
        <div className="p-5 border-b border-[#DEC49E] flex items-center gap-3">
          <BrandLogo size="md" />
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
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Mobile App Top Header Bar */}
        <header className="md:hidden h-[56px] bg-[#4B2E1E] text-[#F8F1E6] px-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" />
            <h1 className="text-base font-bold text-[#F8F1E6] truncate">
              {activeTab === 'inventory' && 'Inventory'}
              {activeTab === 'expenses' && 'Expenses'}
              {activeTab === 'revenue' && 'Revenue & Profit'}
              {activeTab === 'orders' && 'Orders'}
              {activeTab === 'products' && 'Products'}
              {activeTab === 'clients' && 'Clients'}
              {activeTab === 'inquiries' && 'Enquiries'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === 'products' && (
              <button
                type="button"
                onClick={openAddProductModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D4AF7A] text-[#4B2E1E] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}
            {activeTab === 'orders' && (
              <button
                type="button"
                onClick={() => setIsAddOrderOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D4AF7A] text-[#4B2E1E] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}
            {activeTab === 'expenses' && (
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D4AF7A] text-[#4B2E1E] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchAllData}
              className="p-2 rounded-lg bg-[#382216] text-[#F8F1E6]"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#382216] text-[#F8F1E6] hover:bg-red-700 text-xs font-semibold transition-colors"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Desktop Top Bar */}
        <header className="hidden md:flex h-16 bg-white/90 border-b border-[#DEC49E] px-6 items-center justify-between sticky top-0 z-20">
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
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DEC49E] bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-sm font-semibold text-[#4B2E1E] transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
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

        <div className="p-4 sm:p-6 pb-24 md:pb-6 space-y-5 sm:space-y-6 flex-1">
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
                  <div className="text-sm text-[#8C6F54] font-medium">
                    {expenseCategoryFilter === 'all' ? 'Total Expenses' : `${expenseCategoryFilter} Expenses`}
                  </div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(filteredExpenses.reduce((sum, e) => sum + e.amount, 0))}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">
                    {filteredExpenses.length} {expenseCategoryFilter === 'all' ? 'entries' : `of ${expenses.length} entries`}
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Shipping &amp; Delivery Expenses</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(
                      filteredExpenses
                        .filter(e => e.category === ExpenseCategory.SHIPPING)
                        .reduce((s, e) => s + e.amount, 0)
                    )}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">
                    {filteredExpenses.filter(e => e.category === ExpenseCategory.SHIPPING).length} entries
                  </div>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-sm text-[#8C6F54] font-medium">Materials &amp; Supplies</div>
                  <div className="text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(
                      filteredExpenses
                        .filter(e => e.category !== ExpenseCategory.SHIPPING)
                        .reduce((s, e) => s + e.amount, 0)
                    )}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-1">
                    {filteredExpenses.filter(e => e.category !== ExpenseCategory.SHIPPING).length} entries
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
                  {/* Mobile Expense Cards */}
                  <div className="md:hidden divide-y divide-[#E6D5C1]">
                    {expenses
                      .filter(exp => expenseCategoryFilter === 'all' || exp.category === expenseCategoryFilter)
                      .map(exp => (
                        <div key={exp.id} className="p-4 flex items-start justify-between gap-3 bg-white">
                          <div className="min-w-0 space-y-1">
                            <div className="font-semibold text-sm text-[#4B2E1E]">{exp.title}</div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E] text-xs font-medium">
                                {exp.category}
                              </span>
                              <span className="text-xs text-[#8C6F54] num-normal">{exp.date}</span>
                            </div>
                            {exp.notes && <div className="text-xs text-[#8C6F54]">{exp.notes}</div>}
                          </div>
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <div className="text-base font-bold text-[#4B2E1E] num-normal">
                              {formatINR(exp.amount)}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp.id)}
                              className="p-1.5 rounded-md text-red-600 bg-red-50 border border-red-200"
                              title="Delete Expense"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>

                  {/* Desktop Expense Table */}
                  <table className="hidden md:table w-full text-left text-sm text-[#4B2E1E]">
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
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">
                    {orderStageFilter === 'all' ? 'All Orders' : `Filtered: ${orderStageFilter}`}
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {filteredOrders.length}
                  </div>
                  <div className="text-xs font-semibold text-[#4B2E1E] mt-0.5 num-normal">
                    {formatINR(filteredOrders.reduce((s, o) => s + (o.total || 0), 0))}
                  </div>
                </div>
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Order Placed</div>
                  <div className="text-xl sm:text-2xl font-bold text-blue-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Order Placed').length}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-0.5 num-normal">
                    {formatINR(
                      orders
                        .filter(o => normalizedOrderStage(o.status) === 'Order Placed')
                        .reduce((s, o) => s + (o.total || 0), 0)
                    )}
                  </div>
                </div>
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Need to Order</div>
                  <div className="text-xl sm:text-2xl font-bold text-amber-800 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Need to Order').length}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-0.5 num-normal">
                    {formatINR(
                      orders
                        .filter(o => normalizedOrderStage(o.status) === 'Need to Order')
                        .reduce((s, o) => s + (o.total || 0), 0)
                    )}
                  </div>
                </div>
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Delivered</div>
                  <div className="text-xl sm:text-2xl font-bold text-emerald-700 mt-1 num-normal">
                    {orders.filter(o => normalizedOrderStage(o.status) === 'Delivered').length}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-0.5 num-normal">
                    {formatINR(
                      orders
                        .filter(o => normalizedOrderStage(o.status) === 'Delivered')
                        .reduce((s, o) => s + (o.total || 0), 0)
                    )}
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
                  {/* Mobile Order Cards */}
                  <div className="md:hidden divide-y divide-[#E6D5C1]">
                    {orders
                      .filter(o => orderStageFilter === 'all' || normalizedOrderStage(o.status) === orderStageFilter)
                      .map(order => {
                        const stage = normalizedOrderStage(order.status);
                        return (
                          <div key={order.id} className="p-4 space-y-3 bg-white">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-bold text-sm text-[#4B2E1E] num-normal">#{order.orderNumber}</div>
                                <div className="text-xs text-[#8C6F54]">
                                  {new Date(order.createdAt).toLocaleDateString('en-IN')}
                                </div>
                              </div>
                              <div className="text-base font-bold text-[#4B2E1E] num-normal">
                                {formatINR(order.total)}
                              </div>
                            </div>

                            <div className="text-xs text-[#4B2E1E] space-y-0.5">
                              <div className="font-semibold text-sm">{order.customerName}</div>
                              <div className="text-[#8C6F54]">{order.customerPhone || order.customerEmail}</div>
                              <div className="text-[#8C6F54]">
                                {order.shippingAddress?.city || '-'}, {order.shippingAddress?.state || '-'}
                              </div>
                            </div>

                            <div className="p-2.5 rounded-lg bg-[#FAF6F0] border border-[#E6D5C1] space-y-1">
                              {order.items.map((it, idx) => (
                                <div key={idx} className="text-xs text-[#4B2E1E] num-normal">
                                  {it.productName} — Qty: {it.quantity} ({formatINR(it.price)})
                                </div>
                              ))}
                            </div>

                            <div className="space-y-2">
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
                                className={`w-full px-3 py-2 rounded-lg text-xs font-semibold border ${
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
                              {stage !== 'Delivered' && (
                                <button
                                  type="button"
                                  onClick={() => promptDeliveryStatus(order)}
                                  className="w-full py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold"
                                >
                                  Mark Delivered &amp; Add Expense
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Desktop Order Table */}
                  <table className="hidden md:table w-full text-left text-sm text-[#4B2E1E]">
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
              {/* Filtered Product Summary Cards */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Products</div>
                  <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {filteredProducts.length}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-0.5">
                    {filteredProducts.length !== products.length ? `Of ${products.length} total` : 'Total catalog'}
                  </div>
                </div>
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Available Count</div>
                  <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {filteredProducts.reduce((s, p) => s + (p.stockCount ?? 0), 0)}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-0.5">Units in stock</div>
                </div>
                <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#DEC49E] shadow-sm">
                  <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Stock Amount</div>
                  <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
                    {formatINR(filteredProducts.reduce((s, p) => s + (p.price || 0) * (p.stockCount ?? 0), 0))}
                  </div>
                  <div className="text-xs text-[#8C6F54] mt-0.5">Filtered value</div>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center bg-white p-4 rounded-xl border border-[#DEC49E] shadow-sm">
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

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* Category Filter */}
                  <div className="flex items-center gap-1.5">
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

                  {/* Two View Styles Toggle: Table View / Shopping Card Image View */}
                  <div className="inline-flex items-center p-1 rounded-lg bg-[#FAF6F0] border border-[#DEC49E]">
                    <button
                      type="button"
                      onClick={() => setProductViewStyle('table')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        productViewStyle === 'table'
                          ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                          : 'text-[#4B2E1E] hover:bg-[#E6D5C1]/50'
                      }`}
                    >
                      <TableIcon className="w-3.5 h-3.5" />
                      <span>Table View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductViewStyle('card')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        productViewStyle === 'card'
                          ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                          : 'text-[#4B2E1E] hover:bg-[#E6D5C1]/50'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Image Card View</span>
                    </button>
                  </div>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#DEC49E] p-10 text-center text-sm text-[#8C6F54] shadow-sm">
                  No products found. Click &ldquo;Add Product&rdquo; to add a new item.
                </div>
              ) : productViewStyle === 'table' ? (
                /* STYLE 1: TABLE VIEW (Mobile Cards on phone, Full Table on desktop) */
                <div className="bg-white rounded-xl border border-[#DEC49E] overflow-hidden shadow-sm">
                  {/* Mobile Product List Cards */}
                  <div className="md:hidden divide-y divide-[#E6D5C1]">
                    {filteredProducts.map(product => (
                      <div key={product.id} className="p-4 space-y-3 bg-white">
                        <div className="flex items-start gap-3">
                          {product.images && product.images.length > 0 ? (
                            <img
                              src={getPreviewImageUrl(product.images[0])}
                              alt={product.name}
                              className="w-16 h-16 rounded-xl object-cover border border-[#DEC49E] bg-[#FAF6F0] shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-xl border border-dashed border-[#DEC49E] bg-[#FAF6F0] flex items-center justify-center text-[#8C6F54] shrink-0">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                {product.productCode && (
                                  <div className="text-xs font-semibold text-[#8C6F54] num-normal">
                                    Code: {product.productCode}
                                  </div>
                                )}
                                <div className="font-bold text-base text-[#4B2E1E]">{product.name}</div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-base font-bold text-[#4B2E1E] num-normal">
                                  {formatINR(product.price)}
                                </div>
                                <div className="text-[11px] font-medium text-[#8C6F54] num-normal">
                                  / {product.priceQty || 1} Qty
                                </div>
                              </div>
                            </div>
                            <div className="text-xs text-[#8C6F54] mt-0.5">{product.categoryLabel}{product.dimensions ? ` • ${product.dimensions}` : ''}</div>
                            {product.description && (
                              <div className="text-xs text-[#4B2E1E]/80 bg-[#FAF6F0] px-2 py-1.5 rounded-lg border border-[#E6D5C1]/80 mt-1.5 line-clamp-2">
                                {product.description}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-[#FAF6F0] px-3 py-2 rounded-lg border border-[#E6D5C1]">
                          <span className="text-xs font-medium text-[#8C6F54]">Available Qty:</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateProductStock(product, -1)}
                              disabled={(product.stockCount ?? 0) <= 0}
                              className="w-8 h-8 rounded-lg border border-[#DEC49E] bg-white flex items-center justify-center text-[#4B2E1E] disabled:opacity-40"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="min-w-[26px] text-center font-bold text-sm text-[#4B2E1E] num-normal">
                              {product.stockCount !== undefined ? product.stockCount : '—'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateProductStock(product, 1)}
                              className="w-8 h-8 rounded-lg border border-[#DEC49E] bg-white flex items-center justify-center text-[#4B2E1E]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openReuseProductModal(product)}
                            className="flex-1 py-2 px-3 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-xs font-semibold text-[#4B2E1E] flex items-center justify-center gap-1"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Reuse</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingProduct(product)}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProductModal(product)}
                            className="p-2 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E]"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id, product.name)}
                            className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-sm text-[#4B2E1E]">
                      <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
                        <tr>
                          <th className="p-4">Images</th>
                          <th className="p-4">Code</th>
                          <th className="p-4">Item Name &amp; Description</th>
                          <th className="p-4">Category</th>
                          <th className="p-4">Size / Medium</th>
                          <th className="p-4">Price / Qty</th>
                          <th className="p-4">Available Qty</th>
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
                              {product.productCode ? (
                                <span className="inline-block px-2 py-1 rounded-md bg-[#FAF6F0] border border-[#DEC49E] text-xs font-semibold text-[#4B2E1E] num-normal">
                                  {product.productCode}
                                </span>
                              ) : (
                                <span className="text-xs text-[#8C6F54]">—</span>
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
                              <div>{formatINR(product.price)}</div>
                              <div className="text-[11px] font-normal text-[#8C6F54]">
                                / {product.priceQty || 1} Qty
                              </div>
                            </td>
                            <td className="p-4 align-top">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateProductStock(product, -1)}
                                  disabled={(product.stockCount ?? 0) <= 0}
                                  className="w-6 h-6 rounded border border-[#DEC49E] bg-[#FAF6F0] hover:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E] disabled:opacity-40"
                                  title="Decrease available count"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="min-w-[28px] text-center font-bold text-[#4B2E1E] num-normal">
                                  {product.stockCount !== undefined ? product.stockCount : '—'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateProductStock(product, 1)}
                                  className="w-6 h-6 rounded border border-[#DEC49E] bg-[#FAF6F0] hover:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E]"
                                  title="Increase available count"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="mt-1">
                                {product.stockCount === undefined ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" /> Open Stock
                                  </span>
                                ) : product.stockCount > 0 ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" /> Available
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                                    Out of Stock
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 align-top text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openReuseProductModal(product)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#DEC49E] bg-[#FAF6F0] text-xs font-semibold text-[#4B2E1E] hover:bg-[#E6D5C1]"
                                  title="Reuse this product for another size or variant"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Reuse</span>
                                </button>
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
              ) : (
                /* STYLE 2: SHOPPING CARD IMAGE VIEW */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredProducts.map(product => {
                    const imgs = product.images || [];
                    const activeIdx = Math.min(cardImageIndexes[product.id] || 0, Math.max(0, imgs.length - 1));
                    const activeImgUrl = imgs[activeIdx];

                    return (
                      <div
                        key={product.id}
                        className="bg-white rounded-2xl border border-[#DEC49E] shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col"
                      >
                        {/* Card Image Showcase */}
                        <div className="relative aspect-[4/3] bg-[#FAF6F0] border-b border-[#E6D5C1] overflow-hidden">
                          {activeImgUrl ? (
                            <img
                              src={getPreviewImageUrl(activeImgUrl)}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-[#8C6F54] gap-1">
                              <ImageIcon className="w-8 h-8 opacity-60" />
                              <span className="text-xs">No image URL</span>
                            </div>
                          )}

                          {/* Category & Image Count Badges */}
                          <div className="absolute top-3 left-3">
                            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white/95 text-[#4B2E1E] border border-[#DEC49E] shadow-sm">
                              {product.categoryLabel}
                            </span>
                          </div>
                          {imgs.length > 0 && (
                            <div className="absolute top-3 right-3">
                              <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[#4B2E1E]/90 text-[#F8F1E6] num-normal">
                                {activeIdx + 1} / {imgs.length}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Thumbnail Selector Strip (for up to 5 images) */}
                        {imgs.length > 1 && (
                          <div className="px-3 pt-2.5 flex items-center gap-1.5 overflow-x-auto">
                            {imgs.slice(0, 5).map((imgUrl, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setCardImageIndexes(prev => ({ ...prev, [product.id]: idx }))}
                                className={`w-10 h-10 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                                  activeIdx === idx
                                    ? 'border-[#4B2E1E] ring-1 ring-[#D4AF7A]'
                                    : 'border-[#DEC49E] opacity-70 hover:opacity-100'
                                }`}
                                title={`Show image ${idx + 1}`}
                              >
                                <img
                                  src={getPreviewImageUrl(imgUrl)}
                                  alt={`${product.name} ${idx + 1}`}
                                  className="w-full h-full object-cover bg-[#FAF6F0]"
                                />
                              </button>
                            ))}
                          </div>
                        )}

                          {/* Card Body */}
                          <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                            <div className="space-y-1.5">
                              {product.productCode && (
                                <div className="text-xs font-semibold text-[#8C6F54] num-normal">
                                  Code: {product.productCode}
                                </div>
                              )}
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-base font-bold text-[#4B2E1E] leading-snug">
                                  {product.name}
                                </h3>
                                {product.stockCount === undefined ? (
                                  <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                    Open Stock
                                  </span>
                                ) : product.stockCount > 0 ? (
                                  <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 num-normal">
                                    Avail: {product.stockCount}
                                  </span>
                                ) : (
                                  <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200">
                                    Out of Stock
                                  </span>
                                )}
                              </div>

                              {product.description && (
                                <p className="text-xs text-[#8C6F54] line-clamp-2">
                                  {product.description}
                                </p>
                              )}

                              {(product.dimensions || product.medium) && (
                                <div className="text-xs text-[#8C6F54] pt-1 space-y-0.5">
                                  {product.dimensions && <div>Size: {product.dimensions}</div>}
                                  {product.medium && <div>Medium: {product.medium}</div>}
                                </div>
                              )}

                              {/* Available Count Control on Card */}
                              <div className="pt-1 flex items-center justify-between text-xs bg-[#FAF6F0] px-2.5 py-1.5 rounded-lg border border-[#E6D5C1]">
                                <span className="font-medium text-[#8C6F54]">Available Qty:</span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateProductStock(product, -1)}
                                    disabled={(product.stockCount ?? 0) <= 0}
                                    className="w-5 h-5 rounded border border-[#DEC49E] bg-white hover:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E] disabled:opacity-40"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="min-w-[22px] text-center font-bold text-[#4B2E1E] num-normal">
                                    {product.stockCount !== undefined ? product.stockCount : '—'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateProductStock(product, 1)}
                                    className="w-5 h-5 rounded border border-[#DEC49E] bg-white hover:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E]"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Card Footer: Price + Actions */}
                            <div className="pt-3 border-t border-[#E6D5C1] flex items-center justify-between gap-2">
                              <div>
                                <div className="flex items-baseline gap-1">
                                  <span className="text-lg font-bold text-[#4B2E1E] num-normal">
                                    {formatINR(product.price)}
                                  </span>
                                  <span className="text-xs font-medium text-[#8C6F54] num-normal">
                                    / {product.priceQty || 1} Qty
                                  </span>
                                </div>
                                {product.originalPrice && product.originalPrice > product.price && (
                                  <div className="text-xs text-[#8C6F54] line-through num-normal">
                                    {formatINR(product.originalPrice)}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openReuseProductModal(product)}
                                  className="px-2 py-1.5 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E] text-xs font-semibold hover:bg-[#E6D5C1] inline-flex items-center gap-1"
                                  title="Reuse product for new size or variant"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>Reuse</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setViewingProduct(product)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold hover:bg-[#382216]"
                                  title="View Details"
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditProductModal(product)}
                                  className="p-1.5 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E] hover:bg-[#E6D5C1]"
                                  title="Edit Product"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(product.id, product.name)}
                                  className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                                  title="Delete Product"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
                  {/* Mobile Client Cards */}
                  <div className="md:hidden divide-y divide-[#E6D5C1]">
                    {clients.map(client => (
                      <div key={client.id} className="p-4 space-y-2 bg-white">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-base text-[#4B2E1E]">{client.name}</div>
                          <div className="font-bold text-sm text-[#4B2E1E] num-normal">
                            {formatINR(client.lifetimeSpend)}
                          </div>
                        </div>
                        <div className="text-xs text-[#8C6F54] space-y-0.5">
                          <div>Phone: {client.phone || '—'}</div>
                          <div>Email: {client.email || '—'}</div>
                          <div>City: {client.city || '—'} • Orders: {client.totalOrders}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Client Table */}
                  <table className="hidden md:table w-full text-left text-sm text-[#4B2E1E]">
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#4B2E1E]">
                  {editingProduct ? 'Edit Product' : reusingFromName ? 'Add Product (Reusing Existing)' : 'Add Product'}
                </h3>
                {reusingFromName && (
                  <p className="text-xs text-[#8C6F54] mt-0.5">
                    Copied from &ldquo;{reusingFromName}&rdquo; — update Product Code, Size, Price, or Count and save as a new product.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddProductOpen(false);
                  setEditingProduct(null);
                  setReusingFromName(null);
                }}
                className="p-1.5 rounded-lg hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Product Code</label>
                  <input
                    type="text"
                    value={newProductCode}
                    onChange={(e) => setNewProductCode(e.target.value)}
                    placeholder="e.g. MK-SMALL"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={newProductName}
                    onChange={(e) => setNewProductName(e.target.value)}
                    placeholder="e.g. Macrame Keychain - Small"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">
                    Available Qty (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newProductStockCount}
                    onChange={(e) => setNewProductStockCount(e.target.value)}
                    placeholder="Optional (no validation)"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                  <p className="text-[11px] text-[#8C6F54] mt-1">
                    Optional — leave blank if you don&apos;t want stock count limits
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEC49E] space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-[#4B2E1E] mb-1">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={newProductPrice}
                      onChange={(e) => setNewProductPrice(e.target.value)}
                      placeholder="e.g. 50"
                      className="w-full px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#4B2E1E] mb-1">
                      Qty (for this Price) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={newProductPriceQty}
                      onChange={(e) => setNewProductPriceQty(e.target.value)}
                      placeholder="e.g. 1"
                      className="w-full px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                    />
                  </div>
                </div>
                <p className="text-xs text-[#4B2E1E] font-medium num-normal">
                  Customer view:{' '}
                  <span className="font-bold">
                    {newProductPrice ? formatINR(Number(newProductPrice)) : '₹50'}
                  </span>{' '}
                  is for{' '}
                  <span className="font-bold">{newProductPriceQty || '1'} Qty</span>
                </p>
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
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Dimensions / Size</label>
                  <input
                    type="text"
                    value={newProductDimensions}
                    onChange={(e) => setNewProductDimensions(e.target.value)}
                    placeholder="e.g. 4 inch x 2 inch"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Medium / Material</label>
                  <input
                    type="text"
                    value={newProductMedium}
                    onChange={(e) => setNewProductMedium(e.target.value)}
                    placeholder="e.g. Cotton Cord, Canvas"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">
                  Product Description (Visible to Customers) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newProductDesc}
                  onChange={(e) => setNewProductDesc(e.target.value)}
                  placeholder="Describe what is included in 1 piece, size, color, material, finish, and care details..."
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
                <p className="text-[11px] text-[#8C6F54] mt-1">
                  Customers see this description clearly on the product card and detail view.
                </p>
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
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
                  <div className="text-xs text-[#8C6F54]">Product Code</div>
                  <div className="font-semibold text-[#4B2E1E] num-normal">{viewingProduct.productCode || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-[#8C6F54]">Price &amp; Qty</div>
                  <div className="font-bold text-[#4B2E1E] num-normal">
                    {formatINR(viewingProduct.price)}{' '}
                    <span className="text-xs font-normal text-[#8C6F54]">
                      / {viewingProduct.priceQty || 1} Qty
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#8C6F54]">Available Qty</div>
                  <div className="font-bold text-[#4B2E1E] num-normal">
                    {viewingProduct.stockCount !== undefined ? viewingProduct.stockCount : 'Open Stock'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#8C6F54]">Dimensions / Size</div>
                  <div className="font-medium text-[#4B2E1E]">{viewingProduct.dimensions || '—'}</div>
                </div>
                <div className="sm:col-span-2">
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
                  openReuseProductModal(p);
                }}
                className="px-4 py-2 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E] text-sm font-semibold hover:bg-[#E6D5C1] inline-flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>Reuse as New Product</span>
              </button>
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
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

      {/* MOBILE APP BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DEC49E] pb-safe shadow-lg">
        <div className="grid grid-cols-5 h-16">
          <button
            type="button"
            onClick={() => {
              setActiveTab('inventory');
              setIsMobileMoreOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
              activeTab === 'inventory' && !isMobileMoreOpen
                ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60'
                : 'text-[#8C6F54]'
            }`}
          >
            <Boxes className="w-5 h-5" />
            <span>Inventory</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('products');
              setIsMobileMoreOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
              activeTab === 'products' && !isMobileMoreOpen
                ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60'
                : 'text-[#8C6F54]'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Products</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('orders');
              setIsMobileMoreOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
              activeTab === 'orders' && !isMobileMoreOpen
                ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60'
                : 'text-[#8C6F54]'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Orders</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('expenses');
              setIsMobileMoreOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
              activeTab === 'expenses' && !isMobileMoreOpen
                ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60'
                : 'text-[#8C6F54]'
            }`}
          >
            <Receipt className="w-5 h-5" />
            <span>Expenses</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMoreOpen(prev => !prev)}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
              isMobileMoreOpen || ['revenue', 'clients', 'inquiries'].includes(activeTab)
                ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60'
                : 'text-[#8C6F54]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* MOBILE APP "MORE" BOTTOM SHEET DRAWER */}
      {isMobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50 flex items-end"
          onClick={() => setIsMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-2xl p-5 pb-8 border-t border-[#DEC49E] shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E6D5C1]">
              <div className="flex items-center gap-3">
                <BrandLogo size="sm" />
                <div>
                  <div className="text-sm font-bold text-[#4B2E1E]">TINTOZA Owner</div>
                  <div className="text-xs text-[#8C6F54]">+91 {user.phone}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMoreOpen(false)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('revenue');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold ${
                  activeTab === 'revenue'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                    : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Revenue &amp; Profit</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('clients');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold ${
                  activeTab === 'clients'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                    : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Clients Directory</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('inquiries');
                  setIsMobileMoreOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold ${
                  activeTab === 'inquiries'
                    ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                    : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Custom Enquiries</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMobileMoreOpen(false);
                logout();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-red-200 bg-red-50 text-sm font-semibold text-red-700"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
