export type ProductCategory = 'texture' | 'thread' | 'canvas' | string;

export interface Product {
  id: string;
  productCode?: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  price: number;
  priceQty?: number; // e.g. Price 50 is for 1 Qty (or pack of N Qty)
  originalPrice?: number;
  dimensions: string; // e.g. "24\" x 36\""
  medium: string;     // e.g. "Plaster & Acrylic on Canvas"
  depth: string;      // e.g. "1.5\" Gallery Profile"
  featured?: boolean;
  bestSeller?: boolean;
  inStock: boolean;
  stockCount?: number; // Optional available stock count (undefined = untracked / always available)
  rating: number;
  reviewsCount: number;
  description: string;
  details: string[];
  images: string[];
  colorPalette: string[];
  badge?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  frameColor?: string;
}

export type UserRole = 'owner' | 'customer';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  addresses?: ShippingAddress[];
}

export interface ShippingAddress {
  id?: string;
  label?: string;
  fullName: string;
  phone?: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export type OrderStatus = 'Order Placed' | 'Need to Order' | 'Delivered' | 'Pending' | 'Crafting' | 'Shipped';

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: ShippingAddress;
  items: {
    productId: string;
    productName: string;
    price: number;
    quantity: number;
    image: string;
    size?: string;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface CustomOrderInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  artType: 'texture' | 'thread' | 'canvas' | 'mixed';
  dimensions: string;
  palettePreferences: string;
  roomType: string;
  budgetRange: string;
  notes: string;
  referenceUrl?: string;
  status: 'New' | 'In Review' | 'Quoted' | 'In Progress' | 'Completed';
  createdAt: string;
}

export interface Review {
  id: string;
  productId?: string;
  author: string;
  city: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  artworkPurchased?: string;
  verifiedBuyer: boolean;
}

import { ExpenseCategory, type ExpenseCategoryType } from '@/enums/category.enum';
export { ExpenseCategory, type ExpenseCategoryType };

export interface StudioExpense {
  id: string;
  title: string;
  category: ExpenseCategoryType;
  amount: number;
  date: string;
  notes?: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  totalOrders: number;
  lifetimeSpend: number;
  lastOrderDate: string;
  status: 'Active' | 'VIP Collector' | 'Inquiry';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  sku?: string;
  unit: string;
  quantity: number;
  minStock: number;
  unitPrice: number;
  supplier?: string;
  location?: string;
  details?: string;
  updatedAt: string;
  createdAt: string;
}

export type InventoryLogAction = 'Stock In' | 'Stock Out' | 'Set Count' | 'Initial Stock';

export interface InventoryLog {
  id: string;
  itemId: string;
  itemName: string;
  action: InventoryLogAction;
  quantityChange: number;
  previousQty: number;
  newQty: number;
  unit: string;
  costAmount: number;
  notes?: string;
  createdAt: string;
}
