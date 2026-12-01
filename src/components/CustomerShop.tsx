'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Product, Order, ShippingAddress } from '@/types';
import { ownerService } from '@/lib/owner-service';
import { useAuth } from '@/context/AuthContext';
import { formatINR, getPreviewImageUrl } from '@/lib/utils';
import CustomerAuthModal from '@/components/CustomerAuthModal';
import { BrandLogo } from '@/components/BrandLogo';
import {
  Search,
  ShoppingCart,
  User as UserIcon,
  LogOut,
  Plus,
  Minus,
  Trash2,
  X,
  MapPin,
  Package,
  CheckCircle2,
  Image as ImageIcon,
  ShoppingBag,
  Phone,
  Check,
  RefreshCw
} from 'lucide-react';

interface CartEntry {
  product: Product;
  quantity: number;
}

type ShopTab = 'shop' | 'orders' | 'addresses';

export default function CustomerShop() {
  const {
    user,
    isCustomer,
    isOwner,
    addDeliveryAddress,
    removeDeliveryAddress,
    setDefaultDeliveryAddress,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<ShopTab>('shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Cart & Product Detail
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailImageIdx, setDetailImageIdx] = useState(0);
  const [cardImageIndexes, setCardImageIndexes] = useState<Record<string, number>>({});

  // Auth & Checkout Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(null);

  // Add New Delivery Address form state (used both in Checkout & Addresses tab)
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Load products from Supabase
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const list = await ownerService.getProducts();
      setProducts(list || []);
    } catch (e) {
      console.error('Failed to load products:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyOrders = async () => {
    if (!user || !isCustomer) return;
    try {
      const list = await ownerService.getCustomerOrders(user.id, user.phone);
      setCustomerOrders(list || []);
    } catch (e) {
      console.error('Failed to load customer orders:', e);
    }
  };

  useEffect(() => {
    fetchProducts();
    try {
      const savedCart = localStorage.getItem('tintoza_cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('tintoza_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    if (isCustomer && user) {
      fetchMyOrders();
      const addresses = user.addresses || [];
      if (addresses.length > 0) {
        const def = addresses.find((a) => a.isDefault) || addresses[0];
        if (def?.id) setSelectedAddressId(def.id);
      }
      setAddrName(user.name || '');
      setAddrPhone(user.phone || '');
    } else {
      setCustomerOrders([]);
    }
  }, [isCustomer, user]);

  // Unique categories from products added by owner
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      if (p.category) {
        map.set(p.category, p.categoryLabel || p.category);
      }
    });
    return Array.from(map.entries());
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.productCode || '').toLowerCase().includes(q) ||
        (p.categoryLabel || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, searchQuery, categoryFilter]);

  const totalCartItems = cart.reduce((s, item) => s + item.quantity, 0);
  const cartTotalAmount = cart.reduce((s, item) => s + item.product.price * item.quantity, 0);

  const openProductDetail = (product: Product) => {
    setSelectedProduct(product);
    setDetailQty(1);
    setDetailImageIdx(0);
  };

  const addToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, product, quantity: existing.quantity + qty } : c
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    showToast(`Added "${product.name}" to cart`);
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.product.id !== productId) return c;
          const next = c.quantity + delta;
          if (next <= 0) return null;
          return { ...c, quantity: next };
        })
        .filter(Boolean) as CartEntry[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  };

  const handleStartCheckout = () => {
    if (cart.length === 0) {
      showToast('Your cart is empty.');
      return;
    }
    if (!isCustomer) {
      setIsCartOpen(false);
      setPendingCheckoutAfterAuth(true);
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
      return;
    }
    setIsCartOpen(false);
    setPlacedOrderNumber(null);
    setIsCheckoutOpen(true);
  };

  const handleAuthSuccess = () => {
    showToast('Signed in successfully');
    if (pendingCheckoutAfterAuth) {
      setPendingCheckoutAfterAuth(false);
      setPlacedOrderNumber(null);
      setIsCheckoutOpen(true);
    }
  };

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrName.trim() || !addrPhone.trim() || !addrStreet.trim() || !addrCity.trim()) {
      alert('Please enter Name, Phone Number, Delivery Address, and City.');
      return;
    }
    setSavingAddr(true);
    try {
      const updated = await addDeliveryAddress({
        label: addrLabel.trim() || 'Other',
        fullName: addrName.trim(),
        phone: addrPhone.replace(/\D/g, '').slice(-10),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        state: addrState.trim() || '-',
        postalCode: addrPin.trim() || '-',
        country: 'India',
        isDefault: (user?.addresses || []).length === 0,
      });
      const added = updated[updated.length - 1];
      if (added?.id) setSelectedAddressId(added.id);
      setIsAddingAddress(false);
      setAddrStreet('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      showToast('Delivery address saved');
    } catch (err: any) {
      alert(err?.message || 'Failed to save address');
    } finally {
      setSavingAddr(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!user || !isCustomer) {
      setIsCheckoutOpen(false);
      setPendingCheckoutAfterAuth(true);
      setIsAuthModalOpen(true);
      return;
    }

    const addresses = user.addresses || [];
    const chosenAddress =
      addresses.find((a) => a.id === selectedAddressId) ||
      addresses.find((a) => a.isDefault) ||
      addresses[0];

    if (!chosenAddress) {
      alert('Please add and select a delivery address before placing your order.');
      setIsAddingAddress(true);
      return;
    }

    setPlacingOrder(true);
    try {
      const order = await ownerService.placeCustomerOrder({
        customer: user,
        address: chosenAddress,
        items: cart,
      });
      setPlacedOrderNumber(order.orderNumber);
      setCart([]);
      await Promise.all([fetchProducts(), fetchMyOrders()]);
      showToast(`Order #${order.orderNumber} placed!`);
    } catch (err: any) {
      alert(err?.message || 'Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  const customerOrderStageLabel = (status: Order['status']) => {
    if (status === 'Delivered') return 'Delivered';
    if (status === 'Need to Order' || status === 'Crafting' || status === 'Shipped') return 'In Progress';
    return 'Order Placed';
  };

  return (
    <div className="min-h-screen bg-[#F8F1E6] text-[#4B2E1E] font-sans flex flex-col">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-[#4B2E1E] text-[#F8F1E6] px-4 py-3 rounded-xl shadow-lg border border-[#D4AF7A] text-sm font-medium">
          {toastMsg}
        </div>
      )}

      {/* TOP NAVIGATION HEADER */}
      <header className="sticky top-0 z-30 bg-[#4B2E1E] text-[#F8F1E6] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[56px] sm:h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <BrandLogo size="sm" />
            <div className="min-w-0">
              <div className="text-base sm:text-lg font-bold text-[#F8F1E6] truncate leading-tight">TINTOZA</div>
              <div className="text-xs text-[#D4AF7A] hidden sm:block">Handmade Art &amp; Decor</div>
            </div>
          </button>

          {/* Desktop Tab Switcher */}
          <nav className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('shop')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'shop' ? 'bg-[#D4AF7A] text-[#4B2E1E]' : 'text-[#F8F1E6] hover:bg-[#382216]'
              }`}
            >
              Shop Products
            </button>
            {isCustomer && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeTab === 'orders' ? 'bg-[#D4AF7A] text-[#4B2E1E]' : 'text-[#F8F1E6] hover:bg-[#382216]'
                  }`}
                >
                  My Orders ({customerOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('addresses')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeTab === 'addresses' ? 'bg-[#D4AF7A] text-[#4B2E1E]' : 'text-[#F8F1E6] hover:bg-[#382216]'
                  }`}
                >
                  Delivery Addresses ({user?.addresses?.length || 0})
                </button>
              </>
            )}
          </nav>

          {/* Right Actions: Cart + Sign In / Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#382216] hover:bg-[#2a1910] text-[#F8F1E6] text-sm font-semibold"
            >
              <ShoppingCart className="w-4 h-4 text-[#D4AF7A]" />
              <span className="hidden sm:inline">Cart</span>
              {totalCartItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#D4AF7A] text-[#4B2E1E] text-xs font-bold num-normal">
                  {totalCartItems}
                </span>
              )}
            </button>

            {isOwner ? (
              <div className="flex items-center gap-2">
                <a
                  href="/owner"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D4AF7A] text-[#4B2E1E] text-xs sm:text-sm font-bold hover:bg-[#E8CA9B]"
                >
                  <span>Owner Portal</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setActiveTab('shop');
                    showToast('Signed out');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-700 text-[#F8F1E6] text-xs sm:text-sm font-semibold"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : isCustomer && user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:block text-right text-xs">
                  <div className="font-bold text-[#F8F1E6]">{user.name}</div>
                  <div className="text-[#D4AF7A] num-normal">+91 {user.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setActiveTab('shop');
                    showToast('Signed out');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-700 text-[#F8F1E6] text-xs sm:text-sm font-semibold"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPendingCheckoutAfterAuth(false);
                  setAuthModalMode('login');
                  setIsAuthModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4AF7A] text-[#4B2E1E] text-xs sm:text-sm font-bold hover:bg-[#E8CA9B]"
              >
                <UserIcon className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-8">
        {/* TAB 1: SHOPPING PAGE (DEFAULT BEFORE & AFTER LOGIN) */}
        {activeTab === 'shop' && (
          <div className="space-y-6">
            {/* Search & Category Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-[#DEC49E] shadow-sm space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#8C6F54] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products by name, code, or details..."
                  className="w-full pl-9 pr-3 py-2.5 bg-[#FAF6F0] border border-[#DEC49E] rounded-xl text-sm text-[#4B2E1E]"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap ${
                    categoryFilter === 'all'
                      ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                      : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]'
                  }`}
                >
                  All ({products.length})
                </button>
                {categories.map(([catKey, catLabel]) => (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setCategoryFilter(catKey)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap ${
                      categoryFilter === catKey
                        ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                        : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]'
                    }`}
                  >
                    {catLabel}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={fetchProducts}
                  className="p-2 rounded-xl border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E] shrink-0"
                  title="Refresh Products"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Product Grid */}
            {loading && products.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#DEC49E] p-12 text-center text-sm text-[#8C6F54]">
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#DEC49E] p-12 text-center text-sm text-[#8C6F54]">
                No products available right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredProducts.map((product) => {
                  const imgs = product.images || [];
                  const activeIdx = Math.min(cardImageIndexes[product.id] || 0, Math.max(0, imgs.length - 1));
                  const activeImg = imgs[activeIdx];
                  const availableCount = product.stockCount;
                  const priceQty = product.priceQty || 1;

                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-2xl border border-[#DEC49E] shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col"
                    >
                      {/* Product Image */}
                      <div
                        onClick={() => openProductDetail(product)}
                        className="relative aspect-[4/3] bg-[#FAF6F0] border-b border-[#E6D5C1] overflow-hidden cursor-pointer"
                      >
                        {activeImg ? (
                          <img
                            src={getPreviewImageUrl(activeImg)}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#8C6F54] gap-1">
                            <ImageIcon className="w-8 h-8 opacity-60" />
                            <span className="text-xs">No Image</span>
                          </div>
                        )}
                        <div className="absolute top-3 left-3">
                          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white/95 text-[#4B2E1E] border border-[#DEC49E] shadow-sm">
                            {product.categoryLabel}
                          </span>
                        </div>
                        {imgs.length > 1 && (
                          <div className="absolute top-3 right-3">
                            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[#4B2E1E]/90 text-[#F8F1E6] num-normal">
                              {activeIdx + 1} / {imgs.length}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Image Thumbnails */}
                      {imgs.length > 1 && (
                        <div className="px-3 pt-2.5 flex items-center gap-1.5 overflow-x-auto">
                          {imgs.slice(0, 5).map((url, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setCardImageIndexes((prev) => ({ ...prev, [product.id]: idx }))}
                              className={`w-10 h-10 rounded-lg overflow-hidden border-2 shrink-0 ${
                                activeIdx === idx ? 'border-[#4B2E1E]' : 'border-[#DEC49E] opacity-70'
                              }`}
                            >
                              <img
                                src={getPreviewImageUrl(url)}
                                alt={`${product.name} ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Product Card Content */}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1.5">
                          {product.productCode && (
                            <div className="text-xs font-semibold text-[#8C6F54] num-normal">
                              Code: {product.productCode}
                            </div>
                          )}
                          <h2
                            onClick={() => openProductDetail(product)}
                            className="text-base font-bold text-[#4B2E1E] leading-snug cursor-pointer hover:underline"
                          >
                            {product.name}
                          </h2>
                          {product.description ? (
                            <p className="text-xs text-[#4B2E1E]/85 bg-[#FAF6F0] px-2.5 py-2 rounded-lg border border-[#E6D5C1]/80 line-clamp-3">
                              {product.description}
                            </p>
                          ) : (
                            <p className="text-xs text-[#8C6F54]">Handmade piece from TINTOZA.</p>
                          )}
                          {product.dimensions && (
                            <div className="text-xs text-[#8C6F54]">Size: {product.dimensions}</div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-[#E6D5C1] space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="flex items-baseline gap-1">
                                <span className="text-lg font-bold text-[#4B2E1E] num-normal">
                                  {formatINR(product.price)}
                                </span>
                                <span className="text-xs font-semibold text-[#8C6F54] num-normal">
                                  / {priceQty} Qty
                                </span>
                              </div>
                              {product.originalPrice && product.originalPrice > product.price && (
                                <div className="text-xs text-[#8C6F54] line-through num-normal">
                                  {formatINR(product.originalPrice)}
                                </div>
                              )}
                            </div>

                            {availableCount !== undefined && availableCount > 0 ? (
                              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 num-normal shrink-0">
                                Available: {availableCount}
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 shrink-0">
                                Available
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => openProductDetail(product)}
                              className="py-2 px-3 rounded-xl border border-[#DEC49E] bg-[#FAF6F0] text-xs font-semibold text-[#4B2E1E] hover:bg-[#E6D5C1]"
                            >
                              View Details
                            </button>
                            <button
                              type="button"
                              onClick={() => addToCart(product, 1)}
                              className="py-2 px-3 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold hover:bg-[#382216]"
                            >
                              Add to Cart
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

        {/* TAB 2: MY ORDERS (LOGGED IN CUSTOMER) */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-lg sm:text-xl font-bold text-[#4B2E1E]">My Orders</h1>
              <button
                type="button"
                onClick={fetchMyOrders}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DEC49E] bg-white text-xs font-semibold text-[#4B2E1E]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {!isCustomer ? (
              <div className="bg-white p-8 rounded-2xl border border-[#DEC49E] text-center space-y-3">
                <p className="text-sm text-[#8C6F54]">Sign in with your mobile number to view your orders.</p>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold"
                >
                  Sign In
                </button>
              </div>
            ) : customerOrders.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-[#DEC49E] text-center space-y-3">
                <p className="text-sm text-[#8C6F54]">You have not placed any orders yet.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('shop')}
                  className="px-5 py-2.5 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold"
                >
                  Browse Products
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {customerOrders.map((ord) => (
                  <div key={ord.id} className="bg-white rounded-2xl border border-[#DEC49E] p-4 sm:p-5 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6D5C1]">
                      <div>
                        <div className="font-bold text-base text-[#4B2E1E] num-normal">Order #{ord.orderNumber}</div>
                        <div className="text-xs text-[#8C6F54]">
                          {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                            ord.status === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-[#FAF6F0] text-[#4B2E1E] border-[#DEC49E]'
                          }`}
                        >
                          {customerOrderStageLabel(ord.status)}
                        </span>
                        <span className="text-base font-bold text-[#4B2E1E] num-normal">
                          {formatINR(ord.total)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <span className="font-medium text-[#4B2E1E]">{it.productName}</span>
                          <span className="text-[#8C6F54] num-normal">
                            Qty: {it.quantity} × {formatINR(it.price)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {ord.shippingAddress && (
                      <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6D5C1] text-xs text-[#4B2E1E]">
                        <strong>Deliver to:</strong> {ord.shippingAddress.fullName} ({ord.shippingAddress.phone || ord.customerPhone}) — {ord.shippingAddress.street}, {ord.shippingAddress.city}, {ord.shippingAddress.state} {ord.shippingAddress.postalCode}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MULTIPLE DELIVERY ADDRESSES */}
        {activeTab === 'addresses' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="text-lg sm:text-xl font-bold text-[#4B2E1E]">Delivery Addresses</h1>
              {isCustomer && (
                <button
                  type="button"
                  onClick={() => setIsAddingAddress((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-xs sm:text-sm font-semibold"
                >
                  <Plus className="w-4 h-4 text-[#D4AF7A]" />
                  <span>Add Delivery Address</span>
                </button>
              )}
            </div>

            {!isCustomer ? (
              <div className="bg-white p-8 rounded-2xl border border-[#DEC49E] text-center space-y-3">
                <p className="text-sm text-[#8C6F54]">Sign in with your mobile number to manage your delivery addresses.</p>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <>
                {isAddingAddress && (
                  <form
                    onSubmit={handleSaveNewAddress}
                    className="bg-white rounded-2xl border border-[#DEC49E] p-5 space-y-3 shadow-sm"
                  >
                    <h2 className="text-base font-bold text-[#4B2E1E]">New Delivery Address</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#8C6F54] mb-1">Address Label</label>
                        <input
                          type="text"
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          placeholder="Home / Work"
                          className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#8C6F54] mb-1">Customer Name *</label>
                        <input
                          type="text"
                          required
                          value={addrName}
                          onChange={(e) => setAddrName(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#8C6F54] mb-1">Phone Number *</label>
                        <input
                          type="tel"
                          maxLength={10}
                          required
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm num-normal"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#8C6F54] mb-1">Full Address *</label>
                      <input
                        type="text"
                        required
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        placeholder="House No, Street, Area, Landmark"
                        className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        placeholder="City *"
                        className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={addrState}
                        onChange={(e) => setAddrState(e.target.value)}
                        placeholder="State"
                        className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={addrPin}
                        onChange={(e) => setAddrPin(e.target.value)}
                        placeholder="Pincode"
                        className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm num-normal"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingAddress(false)}
                        className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingAddr}
                        className="px-5 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold"
                      >
                        {savingAddr ? 'Saving...' : 'Save Address'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(user?.addresses || []).map((addr) => (
                    <div
                      key={addr.id}
                      className="bg-white rounded-2xl border border-[#DEC49E] p-4 space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-[#FAF6F0] border border-[#DEC49E] text-xs font-bold text-[#4B2E1E]">
                            {addr.label || 'Address'}
                          </span>
                          {addr.isDefault && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!addr.isDefault && addr.id && (
                            <button
                              type="button"
                              onClick={() => setDefaultDeliveryAddress(addr.id!)}
                              className="text-xs font-semibold text-[#4B2E1E] underline"
                            >
                              Set Default
                            </button>
                          )}
                          {addr.id && (
                            <button
                              type="button"
                              onClick={() => removeDeliveryAddress(addr.id!)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                              title="Remove address"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-[#4B2E1E]">{addr.fullName}</div>
                      <div className="text-xs text-[#8C6F54] flex items-center gap-1 num-normal">
                        <Phone className="w-3.5 h-3.5" /> +91 {addr.phone || user?.phone}
                      </div>
                      <div className="text-sm text-[#4B2E1E]">
                        {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DEC49E] pb-safe shadow-lg">
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold ${
              activeTab === 'shop' ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60' : 'text-[#8C6F54]'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Shop</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[#8C6F54]"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>Cart ({totalCartItems})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isCustomer) {
                setIsAuthModalOpen(true);
              } else {
                setActiveTab('orders');
              }
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold ${
              activeTab === 'orders' ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60' : 'text-[#8C6F54]'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Orders</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isCustomer) {
                setIsAuthModalOpen(true);
              } else {
                setActiveTab('addresses');
              }
            }}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold ${
              activeTab === 'addresses' ? 'text-[#4B2E1E] border-t-2 border-[#4B2E1E] bg-[#FAF6F0]/60' : 'text-[#8C6F54]'
            }`}
          >
            <MapPin className="w-5 h-5" />
            <span>Addresses</span>
          </button>
        </div>
      </nav>

      {/* MODAL: PRODUCT DETAIL (AVAILABLE BEFORE & AFTER LOGIN) */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-[#E6D5C1] mb-4">
              <div>
                {selectedProduct.productCode && (
                  <div className="text-xs font-semibold text-[#8C6F54] num-normal">
                    Code: {selectedProduct.productCode}
                  </div>
                )}
                <h3 className="text-lg font-bold text-[#4B2E1E]">{selectedProduct.name}</h3>
                <div className="text-xs text-[#8C6F54]">{selectedProduct.categoryLabel}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Images Gallery */}
              <div className="space-y-2.5">
                <div className="aspect-square rounded-xl bg-[#FAF6F0] border border-[#DEC49E] overflow-hidden">
                  {selectedProduct.images && selectedProduct.images.length > 0 ? (
                    <img
                      src={getPreviewImageUrl(selectedProduct.images[detailImageIdx] || selectedProduct.images[0])}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8C6F54]">
                      <ImageIcon className="w-10 h-10 opacity-50" />
                    </div>
                  )}
                </div>

                {selectedProduct.images && selectedProduct.images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {selectedProduct.images.slice(0, 5).map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDetailImageIdx(idx)}
                        className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                          detailImageIdx === idx ? 'border-[#4B2E1E]' : 'border-[#DEC49E] opacity-70'
                        }`}
                      >
                        <img
                          src={getPreviewImageUrl(imgUrl)}
                          alt={`${selectedProduct.name} ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-2xl font-bold text-[#4B2E1E] num-normal">
                        {formatINR(selectedProduct.price)}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#FAF6F0] border border-[#DEC49E] text-[#4B2E1E] num-normal">
                        For {selectedProduct.priceQty || 1} Qty
                      </span>
                    </div>
                    {selectedProduct.originalPrice && selectedProduct.originalPrice > selectedProduct.price && (
                      <div className="text-sm text-[#8C6F54] line-through num-normal mt-0.5">
                        {formatINR(selectedProduct.originalPrice)}
                      </div>
                    )}
                  </div>

                  <div>
                    {selectedProduct.stockCount !== undefined && selectedProduct.stockCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 num-normal">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Available Qty: {selectedProduct.stockCount}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Available to Order
                      </span>
                    )}
                  </div>

                  {(selectedProduct.dimensions || selectedProduct.medium) && (
                    <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6D5C1] text-xs space-y-1 text-[#4B2E1E]">
                      {selectedProduct.dimensions && (
                        <div>
                          <span className="text-[#8C6F54]">Size: </span>
                          <strong>{selectedProduct.dimensions}</strong>
                        </div>
                      )}
                      {selectedProduct.medium && (
                        <div>
                          <span className="text-[#8C6F54]">Medium: </span>
                          <strong>{selectedProduct.medium}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEC49E]">
                    <div className="text-xs font-bold text-[#8C6F54] mb-1">Product Description</div>
                    <p className="text-sm text-[#4B2E1E] whitespace-pre-wrap leading-relaxed">
                      {selectedProduct.description || 'Handmade piece from TINTOZA.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#E6D5C1]">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-[#4B2E1E]">Order Qty:</span>
                      <div className="text-xs text-[#8C6F54] num-normal">
                        {detailQty} × {formatINR(selectedProduct.price)} ({detailQty * (selectedProduct.priceQty || 1)} total pcs)
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                        className="w-8 h-8 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[28px] text-center font-bold num-normal">{detailQty}</span>
                      <button
                        type="button"
                        onClick={() => setDetailQty((q) => q + 1)}
                        className="w-8 h-8 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(selectedProduct, detailQty);
                      setSelectedProduct(null);
                      setIsCartOpen(true);
                    }}
                    className="w-full py-3 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
                  >
                    Add to Cart — {formatINR(selectedProduct.price * detailQty)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CART DRAWER */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#DEC49E] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#E6D5C1] bg-[#FAF6F0] flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#4B2E1E]">Shopping Cart ({totalCartItems})</h3>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#E6D5C1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#8C6F54]">
                  Your cart is empty. Browse products and add items to order.
                </div>
              ) : (
                cart.map((entry) => (
                  <div
                    key={entry.product.id}
                    className="p-3 rounded-xl border border-[#DEC49E] bg-[#FAF6F0]/60 flex items-center gap-3"
                  >
                    {entry.product.images?.[0] ? (
                      <img
                        src={getPreviewImageUrl(entry.product.images[0])}
                        alt={entry.product.name}
                        className="w-16 h-16 rounded-lg object-cover border border-[#DEC49E] shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg border border-[#DEC49E] bg-white flex items-center justify-center shrink-0">
                        <ImageIcon className="w-5 h-5 text-[#8C6F54]" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-[#4B2E1E] truncate">{entry.product.name}</div>
                      <div className="text-xs text-[#8C6F54] num-normal">
                        {formatINR(entry.product.price)} / {entry.product.priceQty || 1} Qty
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(entry.product.id, -1)}
                          className="w-7 h-7 rounded border border-[#DEC49E] bg-white flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-sm font-bold num-normal">{entry.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(entry.product.id, 1)}
                          className="w-7 h-7 rounded border border-[#DEC49E] bg-white flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right space-y-2 shrink-0">
                      <div className="text-sm font-bold text-[#4B2E1E] num-normal">
                        {formatINR(entry.product.price * entry.quantity)}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(entry.product.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#E6D5C1] bg-[#FAF6F0] space-y-3">
                <div className="flex items-center justify-between text-base font-bold text-[#4B2E1E]">
                  <span>Total Amount</span>
                  <span className="num-normal">{formatINR(cartTotalAmount)}</span>
                </div>
                <button
                  type="button"
                  onClick={handleStartCheckout}
                  className="w-full py-3 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
                >
                  {isCustomer ? 'Select Delivery Address & Order' : 'Sign In / Register to Order'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL (SELECT / ADD DELIVERY ADDRESS & PLACE ORDER) */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6D5C1] mb-4">
              <h3 className="text-lg font-bold text-[#4B2E1E]">
                {placedOrderNumber ? 'Order Confirmed' : 'Checkout & Delivery Address'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutOpen(false);
                  if (placedOrderNumber) {
                    setPlacedOrderNumber(null);
                    setActiveTab('orders');
                  }
                }}
                className="p-1.5 rounded-lg hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {placedOrderNumber ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                  <Check className="w-7 h-7" />
                </div>
                <div>
                  <div className="text-lg font-bold text-[#4B2E1E] num-normal">
                    Order #{placedOrderNumber} Placed!
                  </div>
                  <p className="text-sm text-[#8C6F54] mt-1">
                    Thank you for ordering with TINTOZA. You can track your order anytime in My Orders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    setPlacedOrderNumber(null);
                    setActiveTab('orders');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold"
                >
                  View My Orders
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Customer Info */}
                {user && (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEC49E] text-sm flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[#4B2E1E]">{user.name}</div>
                      <div className="text-xs text-[#8C6F54] num-normal">+91 {user.phone}</div>
                    </div>
                  </div>
                )}

                {/* Saved Delivery Addresses */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#4B2E1E]">Select Delivery Address *</span>
                    <button
                      type="button"
                      onClick={() => setIsAddingAddress((prev) => !prev)}
                      className="text-xs font-semibold text-[#4B2E1E] underline"
                    >
                      {isAddingAddress ? 'Hide Form' : '+ Add New Address'}
                    </button>
                  </div>

                  {isAddingAddress && (
                    <form
                      onSubmit={handleSaveNewAddress}
                      className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEC49E] space-y-2.5"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          placeholder="Label (Home/Work)"
                          className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm"
                        />
                        <input
                          type="tel"
                          maxLength={10}
                          required
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="Phone Number *"
                          className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm num-normal"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        value={addrName}
                        onChange={(e) => setAddrName(e.target.value)}
                        placeholder="Recipient Name *"
                        className="w-full px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        placeholder="Full Street Address *"
                        className="w-full px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="City *"
                          className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm"
                        />
                        <input
                          type="text"
                          value={addrState}
                          onChange={(e) => setAddrState(e.target.value)}
                          placeholder="State"
                          className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm"
                        />
                        <input
                          type="text"
                          value={addrPin}
                          onChange={(e) => setAddrPin(e.target.value)}
                          placeholder="Pincode"
                          className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm num-normal"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingAddr}
                        className="w-full py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold"
                      >
                        {savingAddr ? 'Saving Address...' : 'Save Delivery Address'}
                      </button>
                    </form>
                  )}

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(user?.addresses || []).length === 0 ? (
                      <div className="p-3 rounded-xl border border-dashed border-[#DEC49E] text-xs text-[#8C6F54]">
                        No delivery addresses saved. Click &ldquo;+ Add New Address&rdquo; above.
                      </div>
                    ) : (
                      (user?.addresses || []).map((addr) => (
                        <label
                          key={addr.id}
                          className={`block p-3 rounded-xl border cursor-pointer transition-colors ${
                            selectedAddressId === addr.id
                              ? 'border-[#4B2E1E] bg-[#FAF6F0]'
                              : 'border-[#DEC49E] bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="deliveryAddress"
                              checked={selectedAddressId === addr.id}
                              onChange={() => setSelectedAddressId(addr.id || '')}
                              className="mt-1"
                            />
                            <div className="text-xs space-y-0.5">
                              <div className="font-bold text-[#4B2E1E]">
                                {addr.label || 'Address'} — {addr.fullName}
                              </div>
                              <div className="text-[#8C6F54] num-normal">+91 {addr.phone || user?.phone}</div>
                              <div className="text-[#4B2E1E]">
                                {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                              </div>
                            </div>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                </div>

                {/* Order Items & Total */}
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6D5C1] space-y-1.5 text-sm">
                  {cart.map((c) => (
                    <div key={c.product.id} className="flex justify-between text-xs">
                      <span>
                        {c.product.name} × {c.quantity}
                      </span>
                      <span className="font-semibold num-normal">{formatINR(c.product.price * c.quantity)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[#DEC49E] flex justify-between font-bold text-base text-[#4B2E1E]">
                    <span>Total Amount</span>
                    <span className="num-normal">{formatINR(cartTotalAmount)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={placingOrder}
                  onClick={handlePlaceOrder}
                  className="w-full py-3 rounded-xl bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216] disabled:opacity-50"
                >
                  {placingOrder ? 'Placing Order...' : `Confirm & Place Order (${formatINR(cartTotalAmount)})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CUSTOMER AUTH MODAL */}
      <CustomerAuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
