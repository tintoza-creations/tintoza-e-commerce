'use client';

import React, { useState, useMemo } from 'react';
import { InventoryItem, InventoryLog, ExpenseCategory } from '@/types';
import { formatINR } from '@/lib/utils';
import {
  Plus,
  Minus,
  Search,
  Edit2,
  Trash2,
  Eye,
  History,
  ArrowUpDown,
  X,
  AlertTriangle,
  CheckCircle2,
  PackageX
} from 'lucide-react';

interface InventorySectionProps {
  items: InventoryItem[];
  logs: InventoryLog[];
  availableCategories: string[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export default function InventorySection({
  items,
  logs,
  availableCategories,
  onRefresh,
  onNotify,
}: InventorySectionProps) {
  const [viewMode, setViewMode] = useState<'items' | 'logs'>('items');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');

  // Add / Edit Item Modal state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<string>(ExpenseCategory.CANVAS_BOARD);
  const [customCategory, setCustomCategory] = useState('');
  const [itemSku, setItemSku] = useState('');
  const [itemUnit, setItemUnit] = useState('pcs');
  const [itemQuantity, setItemQuantity] = useState('0');
  const [itemMinStock, setItemMinStock] = useState('5');
  const [itemUnitPrice, setItemUnitPrice] = useState('0');
  const [itemSupplier, setItemSupplier] = useState('');
  const [itemLocation, setItemLocation] = useState('');
  const [itemDetails, setItemDetails] = useState('');
  const [recordInitialExpense, setRecordInitialExpense] = useState(false);
  const [initialExpenseAmount, setInitialExpenseAmount] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  // Stock Adjustment Modal state (Item Count Management Flow)
  const [adjustingItem, setAdjustingItem] = useState<InventoryItem | null>(null);
  const [adjustMode, setAdjustMode] = useState<'in' | 'out' | 'set'>('in');
  const [adjustAmount, setAdjustAmount] = useState('1');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustRecordExpense, setAdjustRecordExpense] = useState(false);
  const [adjustExpenseAmount, setAdjustExpenseAmount] = useState('');
  const [savingAdjust, setSavingAdjust] = useState(false);

  // Item Detail & History Modal state
  const [viewingItem, setViewingItem] = useState<InventoryItem | null>(null);

  const quickSupplyOptions = [
    ExpenseCategory.CANVAS_BOARD,
    ExpenseCategory.COTTON_MACRAME_THREAD,
    ExpenseCategory.ULLAN_NOOL,
    ExpenseCategory.GLUE_GUNS,
    ExpenseCategory.MACRAME_THREAD,
    ExpenseCategory.BEADS,
    ExpenseCategory.WOOD_STRIPS,
    ExpenseCategory.PAINTING,
    ExpenseCategory.TEXTURE_PASTE,
    ExpenseCategory.TEXTURE_TOOL,
    ExpenseCategory.BOARD,
  ];

  const metrics = useMemo(() => {
    const totalItems = items.length;
    const totalUnits = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
    const outOfStockCount = items.filter((item) => item.quantity <= 0).length;
    const lowStockCount = items.filter((item) => item.quantity > 0 && item.quantity <= item.minStock).length;
    const totalValue = items.reduce((sum, item) => sum + (item.quantity || 0) * (item.unitPrice || 0), 0);
    return { totalItems, totalUnits, outOfStockCount, lowStockCount, totalValue };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.sku || '').toLowerCase().includes(q) ||
        (item.supplier || '').toLowerCase().includes(q) ||
        (item.details || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;

      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'out_of_stock' && item.quantity <= 0) ||
        (stockFilter === 'low_stock' && item.quantity > 0 && item.quantity <= item.minStock) ||
        (stockFilter === 'in_stock' && item.quantity > item.minStock);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [items, searchQuery, categoryFilter, stockFilter]);

  const openAddItemModal = (presetCategory?: string) => {
    setEditingItem(null);
    setItemName(presetCategory || '');
    setItemCategory(presetCategory || ExpenseCategory.CANVAS_BOARD);
    setCustomCategory('');
    setItemSku('');
    setItemUnit('pcs');
    setItemQuantity('0');
    setItemMinStock('5');
    setItemUnitPrice('0');
    setItemSupplier('');
    setItemLocation('');
    setItemDetails('');
    setRecordInitialExpense(false);
    setInitialExpenseAmount('');
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item: InventoryItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.category);
    setCustomCategory('');
    setItemSku(item.sku || '');
    setItemUnit(item.unit || 'pcs');
    setItemQuantity(String(item.quantity));
    setItemMinStock(String(item.minStock));
    setItemUnitPrice(String(item.unitPrice));
    setItemSupplier(item.supplier || '');
    setItemLocation(item.location || '');
    setItemDetails(item.details || '');
    setRecordInitialExpense(false);
    setInitialExpenseAmount('');
    setIsItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCat = itemCategory === '__custom__' ? customCategory.trim() : itemCategory;
    if (!itemName.trim() || !finalCat) {
      alert('Please enter item name and category.');
      return;
    }

    setSavingItem(true);
    try {
      if (editingItem) {
        const res = await fetch('/api/owner/inventory', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingItem.id,
            action: 'update_details',
            name: itemName.trim(),
            category: finalCat,
            sku: itemSku.trim(),
            unit: itemUnit,
            minStock: Number(itemMinStock) || 0,
            unitPrice: Number(itemUnitPrice) || 0,
            supplier: itemSupplier.trim(),
            location: itemLocation.trim(),
            details: itemDetails.trim(),
          }),
        });
        const data = await res.json();
        if (data.success) {
          onNotify(`Updated inventory item "${itemName.trim()}"`);
          setIsItemModalOpen(false);
          await onRefresh();
        } else {
          alert(data.error || 'Failed to update inventory item');
        }
      } else {
        const res = await fetch('/api/owner/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: itemName.trim(),
            category: finalCat,
            sku: itemSku.trim(),
            unit: itemUnit,
            quantity: Number(itemQuantity) || 0,
            minStock: Number(itemMinStock) || 5,
            unitPrice: Number(itemUnitPrice) || 0,
            supplier: itemSupplier.trim(),
            location: itemLocation.trim(),
            details: itemDetails.trim(),
            recordExpense: recordInitialExpense,
            expenseAmount: Number(initialExpenseAmount) || 0,
          }),
        });
        const data = await res.json();
        if (data.success) {
          onNotify(`Added "${itemName.trim()}" (${Number(itemQuantity) || 0} ${itemUnit}) to inventory`);
          setIsItemModalOpen(false);
          await onRefresh();
        } else {
          alert(data.error || 'Failed to add inventory item');
        }
      }
    } catch {
      alert('Error saving inventory item');
    } finally {
      setSavingItem(false);
    }
  };

  const handleQuickCountStep = async (item: InventoryItem, delta: number) => {
    if (delta < 0 && item.quantity <= 0) return;
    try {
      const res = await fetch('/api/owner/inventory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          action: 'adjust_stock',
          mode: delta > 0 ? 'in' : 'out',
          amount: Math.abs(delta),
          notes: delta > 0 ? 'Quick stock +1' : 'Quick stock -1',
        }),
      });
      const data = await res.json();
      if (data.success) {
        onNotify(`${item.name} count updated to ${data.item.quantity} ${item.unit}`);
        await onRefresh();
      } else {
        alert(data.error || 'Failed to adjust count');
      }
    } catch {
      alert('Error adjusting item count');
    }
  };

  const openAdjustModal = (item: InventoryItem, defaultMode: 'in' | 'out' | 'set' = 'in') => {
    setAdjustingItem(item);
    setAdjustMode(defaultMode);
    setAdjustAmount(defaultMode === 'set' ? String(item.quantity) : '1');
    setAdjustNotes('');
    setAdjustRecordExpense(false);
    setAdjustExpenseAmount(item.unitPrice > 0 ? String(item.unitPrice) : '');
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingItem) return;
    const amt = Math.max(0, Math.round(Number(adjustAmount) || 0));
    if (adjustMode !== 'set' && amt <= 0) {
      alert('Please enter a quantity greater than 0.');
      return;
    }

    setSavingAdjust(true);
    try {
      const res = await fetch('/api/owner/inventory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: adjustingItem.id,
          action: 'adjust_stock',
          mode: adjustMode,
          amount: amt,
          notes: adjustNotes.trim() || (adjustMode === 'in' ? 'Stock added' : adjustMode === 'out' ? 'Stock used' : 'Manual count audit'),
          recordExpense: adjustMode === 'in' && adjustRecordExpense,
          expenseAmount: Number(adjustExpenseAmount) || 0,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onNotify(`Updated "${adjustingItem.name}" count to ${data.item.quantity} ${adjustingItem.unit}`);
        setAdjustingItem(null);
        await onRefresh();
      } else {
        alert(data.error || 'Failed to update stock count');
      }
    } catch {
      alert('Error updating stock count');
    } finally {
      setSavingAdjust(false);
    }
  };

  const handleDeleteItem = async (item: InventoryItem) => {
    if (!confirm(`Delete "${item.name}" from inventory?`)) return;
    try {
      const res = await fetch(`/api/owner/inventory?id=${item.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        onNotify(`Deleted "${item.name}" from inventory`);
        if (viewingItem?.id === item.id) setViewingItem(null);
        await onRefresh();
      } else {
        alert(data.error || 'Failed to delete item');
      }
    } catch {
      alert('Error deleting inventory item');
    }
  };

  const previewNewCount = () => {
    if (!adjustingItem) return 0;
    const amt = Math.max(0, Math.round(Number(adjustAmount) || 0));
    if (adjustMode === 'in') return adjustingItem.quantity + amt;
    if (adjustMode === 'out') return Math.max(0, adjustingItem.quantity - amt);
    return amt;
  };

  const itemCategoriesInDb = useMemo(() => {
    return Array.from(new Set([...availableCategories, ...items.map((i) => i.category).filter(Boolean)]));
  }, [availableCategories, items]);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards - 2x2 grid on mobile, 4 columns on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#DEC49E] shadow-sm">
          <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Inventory Items</div>
          <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">{metrics.totalItems}</div>
          <div className="text-[11px] sm:text-xs text-[#8C6F54] mt-0.5">Tracked in DB</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#DEC49E] shadow-sm">
          <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Total Count</div>
          <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">{metrics.totalUnits}</div>
          <div className="text-[11px] sm:text-xs text-[#8C6F54] mt-0.5">All units in stock</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#DEC49E] shadow-sm">
          <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Low / Out Stock</div>
          <div className="text-xl sm:text-2xl font-bold text-amber-800 mt-1 num-normal">
            {metrics.lowStockCount + metrics.outOfStockCount}
          </div>
          <div className="text-[11px] sm:text-xs text-[#8C6F54] mt-0.5">
            {metrics.lowStockCount} low, {metrics.outOfStockCount} out
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#DEC49E] shadow-sm">
          <div className="text-xs sm:text-sm text-[#8C6F54] font-medium">Stock Value</div>
          <div className="text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 num-normal">
            {formatINR(metrics.totalValue)}
          </div>
          <div className="text-[11px] sm:text-xs text-[#8C6F54] mt-0.5">Current valuation</div>
        </div>
      </div>

      {/* Main Inventory Panel */}
      <div className="bg-white rounded-xl border border-[#DEC49E] shadow-sm overflow-hidden">
        {/* Header Bar with View Switch & Add Item */}
        <div className="p-4 sm:p-5 border-b border-[#E6D5C1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('items')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors text-center ${
                viewMode === 'items'
                  ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                  : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E] hover:bg-[#E6D5C1]/60'
              }`}
            >
              Items ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('logs')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                viewMode === 'logs'
                  ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                  : 'bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E] hover:bg-[#E6D5C1]/60'
              }`}
            >
              <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>History ({logs.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openAddItemModal()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216] transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#D4AF7A]" />
            <span>Add Inventory Item</span>
          </button>
        </div>

        {viewMode === 'items' ? (
          <>
            {/* Search & Filters */}
            <div className="p-4 bg-[#FAF6F0] border-b border-[#E6D5C1] flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#8C6F54] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by item name, SKU, supplier, or details..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] focus:outline-none focus:ring-2 focus:ring-[#4B2E1E]"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] focus:outline-none focus:ring-2 focus:ring-[#4B2E1E]"
              >
                <option value="all">All Categories</option>
                {itemCategoriesInDb.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as any)}
                className="px-3 py-2 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] focus:outline-none focus:ring-2 focus:ring-[#4B2E1E]"
              >
                <option value="all">All Stock Levels</option>
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto">
              {filteredItems.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <div className="text-base font-semibold text-[#4B2E1E]">
                    {items.length === 0
                      ? 'No inventory items in database yet'
                      : 'No items match your search or filter'}
                  </div>
                  <p className="text-sm text-[#8C6F54]">
                    {items.length === 0
                      ? 'Click "Add Inventory Item" or choose a material below to start tracking item counts.'
                      : 'Try clearing the search box or changing the filter.'}
                  </p>
                  {items.length === 0 && (
                    <div className="pt-2 flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                      {quickSupplyOptions.map((supply) => (
                        <button
                          key={supply}
                          type="button"
                          onClick={() => openAddItemModal(supply)}
                          className="px-3 py-1.5 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-xs font-medium text-[#4B2E1E] hover:bg-[#E6D5C1]"
                        >
                          + {supply}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Mobile App Card List */}
                  <div className="md:hidden divide-y divide-[#E6D5C1]">
                    {filteredItems.map((item) => {
                      const isOut = item.quantity <= 0;
                      const isLow = item.quantity > 0 && item.quantity <= item.minStock;
                      const totalVal = (item.quantity || 0) * (item.unitPrice || 0);

                      return (
                        <div key={item.id} className="p-4 space-y-3 bg-white">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-base text-[#4B2E1E]">{item.name}</div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className="px-2 py-0.5 rounded bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E] text-xs font-medium">
                                  {item.category}
                                </span>
                                {item.sku && (
                                  <span className="text-xs text-[#8C6F54]">SKU: {item.sku}</span>
                                )}
                              </div>
                            </div>
                            {isOut ? (
                              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                                Out
                              </span>
                            ) : isLow ? (
                              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                Low
                              </span>
                            ) : (
                              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                In Stock
                              </span>
                            )}
                          </div>

                          {(item.supplier || item.location || item.details) && (
                            <div className="text-xs text-[#8C6F54] space-y-0.5">
                              {(item.supplier || item.location) && (
                                <div>
                                  {item.supplier ? `Supplier: ${item.supplier}` : ''}
                                  {item.supplier && item.location ? ' • ' : ''}
                                  {item.location ? `Loc: ${item.location}` : ''}
                                </div>
                              )}
                              {item.details && <div className="text-[#4B2E1E]/80">{item.details}</div>}
                            </div>
                          )}

                          {/* Touch-friendly Count Stepper + Value */}
                          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF6F0] border border-[#E6D5C1]">
                            <div>
                              <div className="text-xs text-[#8C6F54]">Unit: {formatINR(item.unitPrice)}</div>
                              <div className="text-sm font-bold text-[#4B2E1E] num-normal">
                                Value: {formatINR(totalVal)}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleQuickCountStep(item, -1)}
                                disabled={item.quantity <= 0}
                                className="w-9 h-9 rounded-lg border border-[#DEC49E] bg-white active:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E] disabled:opacity-40"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <div className="min-w-[54px] text-center font-bold text-base text-[#4B2E1E] num-normal">
                                {item.quantity} <span className="text-xs font-normal text-[#8C6F54]">{item.unit}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleQuickCountStep(item, 1)}
                                className="w-9 h-9 rounded-lg border border-[#DEC49E] bg-white active:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E]"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => openAdjustModal(item, 'in')}
                              className="flex-1 py-2 px-3 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <ArrowUpDown className="w-3.5 h-3.5 text-[#D4AF7A]" />
                              <span>Stock In / Out</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewingItem(item)}
                              className="p-2 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E]"
                              title="View"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditItemModal(item)}
                              className="p-2 rounded-lg border border-[#DEC49E] bg-[#FAF6F0] text-[#4B2E1E]"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item)}
                              className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <table className="hidden md:table w-full text-left text-sm text-[#4B2E1E]">
                  <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
                    <tr>
                      <th className="p-4">Item Details</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Supplier / Location</th>
                      <th className="p-4">Unit Price &amp; Value</th>
                      <th className="p-4">Item Count</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6D5C1]/70">
                    {filteredItems.map((item) => {
                      const isOut = item.quantity <= 0;
                      const isLow = item.quantity > 0 && item.quantity <= item.minStock;
                      const totalVal = (item.quantity || 0) * (item.unitPrice || 0);

                      return (
                        <tr key={item.id} className="hover:bg-[#FAF6F0]/70">
                          <td className="p-4 align-top">
                            <div className="font-semibold text-[#4B2E1E]">{item.name}</div>
                            {item.sku && (
                              <div className="text-xs text-[#8C6F54] mt-0.5">SKU: {item.sku}</div>
                            )}
                            {item.details && (
                              <div className="text-xs text-[#4B2E1E]/75 mt-1 max-w-xs">{item.details}</div>
                            )}
                          </td>

                          <td className="p-4 align-top">
                            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-medium bg-[#FAF6F0] text-[#4B2E1E] border border-[#DEC49E]">
                              {item.category}
                            </span>
                          </td>

                          <td className="p-4 align-top text-sm text-[#4B2E1E]">
                            <div>{item.supplier || '—'}</div>
                            {item.location && (
                              <div className="text-xs text-[#8C6F54] mt-0.5">Location: {item.location}</div>
                            )}
                          </td>

                          <td className="p-4 align-top num-normal">
                            <div className="font-medium text-[#4B2E1E]">
                              {formatINR(item.unitPrice)} / {item.unit}
                            </div>
                            <div className="text-xs text-[#8C6F54] mt-0.5">
                              Stock Value: {formatINR(totalVal)}
                            </div>
                          </td>

                          <td className="p-4 align-top">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleQuickCountStep(item, -1)}
                                disabled={item.quantity <= 0}
                                className="w-7 h-7 rounded-md border border-[#DEC49E] bg-[#FAF6F0] hover:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E] disabled:opacity-40"
                                title="Decrease count by 1"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <div className="min-w-[64px] text-center font-bold text-[#4B2E1E] num-normal">
                                {item.quantity} <span className="font-normal text-xs text-[#8C6F54]">{item.unit}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleQuickCountStep(item, 1)}
                                className="w-7 h-7 rounded-md border border-[#DEC49E] bg-[#FAF6F0] hover:bg-[#E6D5C1] flex items-center justify-center text-[#4B2E1E]"
                                title="Increase count by 1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => openAdjustModal(item, 'in')}
                              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#4B2E1E] underline hover:text-[#8C6F54]"
                            >
                              <ArrowUpDown className="w-3 h-3" />
                              <span>Manage Stock In / Out</span>
                            </button>
                            <div className="text-xs text-[#8C6F54] mt-0.5">
                              Min alert: {item.minStock} {item.unit}
                            </div>
                          </td>

                          <td className="p-4 align-top">
                            {isOut ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                                <PackageX className="w-3.5 h-3.5" />
                                <span>Out of Stock</span>
                              </span>
                            ) : isLow ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Low Stock</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>In Stock</span>
                              </span>
                            )}
                          </td>

                          <td className="p-4 align-top text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingItem(item)}
                                className="p-1.5 rounded-md text-[#4B2E1E] hover:bg-[#E6D5C1]/60"
                                title="View Item Detail & History"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditItemModal(item)}
                                className="p-1.5 rounded-md text-[#4B2E1E] hover:bg-[#E6D5C1]/60"
                                title="Edit Item Details"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item)}
                                className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                                title="Delete Item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  </table>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="overflow-x-auto">
            {logs.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#8C6F54]">
                No stock count changes recorded yet. Add an item or update item counts to see movement history.
              </div>
            ) : (
              <>
                {/* Mobile History Cards */}
                <div className="md:hidden divide-y divide-[#E6D5C1]">
                  {logs.map((log) => (
                    <div key={log.id} className="p-4 space-y-1.5 bg-white">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-sm text-[#4B2E1E]">{log.itemName}</div>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            log.action === 'Stock Out'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : log.action === 'Set Count'
                              ? 'bg-[#F2EAE0] text-[#4B2E1E] border border-[#DEC49E]'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {log.action}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs num-normal">
                        <span className={log.quantityChange >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-red-700'}>
                          {log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange} {log.unit}
                        </span>
                        <span className="text-[#4B2E1E]">
                          {log.previousQty} → <strong>{log.newQty}</strong> {log.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#8C6F54]">
                        <span>{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                        {log.costAmount > 0 && <span className="font-semibold text-[#4B2E1E]">{formatINR(log.costAmount)}</span>}
                      </div>
                      {log.notes && <div className="text-xs text-[#8C6F54]">{log.notes}</div>}
                    </div>
                  ))}
                </div>

                {/* Desktop History Table */}
                <table className="hidden md:table w-full text-left text-sm text-[#4B2E1E]">
                <thead className="bg-[#FAF6F0] text-xs font-semibold text-[#8C6F54] border-b border-[#E6D5C1]">
                  <tr>
                    <th className="p-4">Date &amp; Time</th>
                    <th className="p-4">Item Name</th>
                    <th className="p-4">Action</th>
                    <th className="p-4">Count Change</th>
                    <th className="p-4">Previous → New Count</th>
                    <th className="p-4">Cost Amount</th>
                    <th className="p-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6D5C1]/70">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAF6F0]/70">
                      <td className="p-4 text-xs text-[#8C6F54] num-normal">
                        {new Date(log.createdAt).toLocaleString('en-IN')}
                      </td>
                      <td className="p-4 font-semibold text-[#4B2E1E]">{log.itemName}</td>
                      <td className="p-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                            log.action === 'Stock Out'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : log.action === 'Set Count'
                              ? 'bg-[#F2EAE0] text-[#4B2E1E] border border-[#DEC49E]'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4 font-semibold num-normal">
                        <span className={log.quantityChange >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                          {log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange} {log.unit}
                        </span>
                      </td>
                      <td className="p-4 text-[#4B2E1E] num-normal">
                        {log.previousQty} → <strong>{log.newQty}</strong> {log.unit}
                      </td>
                      <td className="p-4 num-normal">
                        {log.costAmount > 0 ? formatINR(log.costAmount) : '—'}
                      </td>
                      <td className="p-4 text-xs text-[#8C6F54]">{log.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </>
            )}
          </div>
        )}
      </div>

      {/* MODAL: ADD / EDIT INVENTORY ITEM */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-5">
              <h3 className="text-lg font-bold text-[#4B2E1E]">
                {editingItem ? 'Edit Inventory Item Details' : 'Add New Inventory Item'}
              </h3>
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="p-1.5 rounded-lg text-[#4B2E1E] hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Item Name *</label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. Canvas Board 16x20"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Category *</label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  >
                    {itemCategoriesInDb.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom Category...</option>
                  </select>
                </div>
              </div>

              {itemCategory === '__custom__' && (
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Custom Category Name *</label>
                  <input
                    type="text"
                    required
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Enter custom category"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {!editingItem && (
                  <div>
                    <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Initial Count *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Unit *</label>
                  <select
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  >
                    <option value="pcs">pcs</option>
                    <option value="packs">packs</option>
                    <option value="rolls">rolls</option>
                    <option value="kg">kg</option>
                    <option value="meters">meters</option>
                    <option value="boxes">boxes</option>
                    <option value="liters">liters</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Min Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    value={itemMinStock}
                    onChange={(e) => setItemMinStock(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>

                <div className={editingItem ? 'col-span-2' : ''}>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Unit Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={itemUnitPrice}
                    onChange={(e) => setItemUnitPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">SKU / Code</label>
                  <input
                    type="text"
                    value={itemSku}
                    onChange={(e) => setItemSku(e.target.value)}
                    placeholder="Optional code"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Supplier</label>
                  <input
                    type="text"
                    value={itemSupplier}
                    onChange={(e) => setItemSupplier(e.target.value)}
                    placeholder="Supplier name"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Storage Location</label>
                  <input
                    type="text"
                    value={itemLocation}
                    onChange={(e) => setItemLocation(e.target.value)}
                    placeholder="e.g. Rack A2"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Inventory Detail / Notes</label>
                <textarea
                  rows={2}
                  value={itemDetails}
                  onChange={(e) => setItemDetails(e.target.value)}
                  placeholder="Size, quality, grade, or usage notes..."
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              {!editingItem && (
                <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#DEC49E] space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-[#4B2E1E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recordInitialExpense}
                      onChange={(e) => setRecordInitialExpense(e.target.checked)}
                      className="rounded border-[#DEC49E]"
                    />
                    <span>Also record initial stock purchase in Expenses</span>
                  </label>
                  {recordInitialExpense && (
                    <div>
                      <label className="block text-xs text-[#8C6F54] mb-1">
                        Total Purchase Amount (₹) (Leave blank to use Count × Unit Price)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={initialExpenseAmount}
                        onChange={(e) => setInitialExpenseAmount(e.target.value)}
                        placeholder={String((Number(itemQuantity) || 0) * (Number(itemUnitPrice) || 0))}
                        className="w-full px-3 py-1.5 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D5C1]">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm font-medium text-[#4B2E1E] hover:bg-[#FAF6F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="px-5 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216] disabled:opacity-50"
                >
                  {savingItem ? 'Saving...' : editingItem ? 'Update Item' : 'Save Inventory Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE ITEM COUNT (STOCK IN / STOCK OUT / SET COUNT) */}
      {adjustingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#4B2E1E]">Manage Item Count</h3>
                <p className="text-sm text-[#8C6F54]">{adjustingItem.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingItem(null)}
                className="p-1.5 rounded-lg text-[#4B2E1E] hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdjustment} className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('in');
                    setAdjustAmount('1');
                  }}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold border ${
                    adjustMode === 'in'
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-[#FAF6F0] text-[#4B2E1E] border-[#DEC49E] hover:bg-[#E6D5C1]'
                  }`}
                >
                  + Stock In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('out');
                    setAdjustAmount('1');
                  }}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold border ${
                    adjustMode === 'out'
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-[#FAF6F0] text-[#4B2E1E] border-[#DEC49E] hover:bg-[#E6D5C1]'
                  }`}
                >
                  - Stock Out
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('set');
                    setAdjustAmount(String(adjustingItem.quantity));
                  }}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold border ${
                    adjustMode === 'set'
                      ? 'bg-[#4B2E1E] text-[#F8F1E6] border-[#4B2E1E]'
                      : 'bg-[#FAF6F0] text-[#4B2E1E] border-[#DEC49E] hover:bg-[#E6D5C1]'
                  }`}
                >
                  Set Count
                </button>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#DEC49E] flex items-center justify-between text-sm">
                <div>
                  <span className="text-[#8C6F54]">Current Count: </span>
                  <strong className="text-[#4B2E1E] num-normal">
                    {adjustingItem.quantity} {adjustingItem.unit}
                  </strong>
                </div>
                <div>
                  <span className="text-[#8C6F54]">New Count: </span>
                  <strong className="text-[#4B2E1E] num-normal">
                    {previewNewCount()} {adjustingItem.unit}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">
                  {adjustMode === 'in'
                    ? `Quantity to Add (${adjustingItem.unit}) *`
                    : adjustMode === 'out'
                    ? `Quantity to Remove (${adjustingItem.unit}) *`
                    : `Final Physical Count (${adjustingItem.unit}) *`}
                </label>
                <input
                  type="number"
                  min={adjustMode === 'set' ? '0' : '1'}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-base font-semibold text-[#4B2E1E] num-normal"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Reason / Notes</label>
                <input
                  type="text"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  placeholder={
                    adjustMode === 'in'
                      ? 'e.g. Purchased new batch from vendor'
                      : adjustMode === 'out'
                      ? 'e.g. Used for Order #TZ-10023'
                      : 'e.g. Monthly stock audit'
                  }
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                />
              </div>

              {adjustMode === 'in' && (
                <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#DEC49E] space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-[#4B2E1E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adjustRecordExpense}
                      onChange={(e) => setAdjustRecordExpense(e.target.checked)}
                      className="rounded border-[#DEC49E]"
                    />
                    <span>Record this restock in Studio Expenses</span>
                  </label>
                  {adjustRecordExpense && (
                    <div>
                      <label className="block text-xs text-[#8C6F54] mb-1">Total Expense Amount (₹) *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={adjustExpenseAmount}
                        onChange={(e) => setAdjustExpenseAmount(e.target.value)}
                        placeholder="Enter purchase amount"
                        className="w-full px-3 py-1.5 bg-white border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D5C1]">
                <button
                  type="button"
                  onClick={() => setAdjustingItem(null)}
                  className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm font-medium text-[#4B2E1E] hover:bg-[#FAF6F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAdjust}
                  className="px-5 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216] disabled:opacity-50"
                >
                  {savingAdjust ? 'Updating...' : 'Confirm Count Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW INVENTORY ITEM DETAIL & ITEM MOVEMENT LOGS */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-xl border border-[#DEC49E] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6D5C1] mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#4B2E1E]">{viewingItem.name}</h3>
                <p className="text-sm text-[#8C6F54]">Inventory Item Detail &amp; Count Flow</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="p-1.5 rounded-lg text-[#4B2E1E] hover:bg-[#FAF6F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-[#FAF6F0] rounded-lg border border-[#DEC49E] text-sm mb-5">
              <div>
                <div className="text-xs text-[#8C6F54]">Current Count</div>
                <div className="font-bold text-[#4B2E1E] num-normal">
                  {viewingItem.quantity} {viewingItem.unit}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">Min Stock Level</div>
                <div className="font-semibold text-[#4B2E1E] num-normal">
                  {viewingItem.minStock} {viewingItem.unit}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">Unit Price</div>
                <div className="font-semibold text-[#4B2E1E] num-normal">{formatINR(viewingItem.unitPrice)}</div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">Total Stock Value</div>
                <div className="font-semibold text-[#4B2E1E] num-normal">
                  {formatINR(viewingItem.quantity * viewingItem.unitPrice)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">Category</div>
                <div className="font-medium text-[#4B2E1E]">{viewingItem.category}</div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">Supplier</div>
                <div className="font-medium text-[#4B2E1E]">{viewingItem.supplier || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">SKU</div>
                <div className="font-medium text-[#4B2E1E]">{viewingItem.sku || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-[#8C6F54]">Location</div>
                <div className="font-medium text-[#4B2E1E]">{viewingItem.location || '—'}</div>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <div className="text-xs text-[#8C6F54]">Details / Notes</div>
                <div className="text-[#4B2E1E] mt-0.5">{viewingItem.details || 'No additional notes'}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-[#4B2E1E] mb-2">Stock Count History for this Item</h4>
              <div className="max-h-60 overflow-y-auto border border-[#DEC49E] rounded-lg">
                {logs.filter((l) => l.itemId === viewingItem.id).length === 0 ? (
                  <div className="p-4 text-sm text-[#8C6F54] text-center">No stock movements recorded yet.</div>
                ) : (
                  <table className="w-full text-left text-xs text-[#4B2E1E]">
                    <thead className="bg-[#FAF6F0] border-b border-[#E6D5C1] text-[#8C6F54]">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Action</th>
                        <th className="p-2.5">Change</th>
                        <th className="p-2.5">Result</th>
                        <th className="p-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D5C1]">
                      {logs
                        .filter((l) => l.itemId === viewingItem.id)
                        .map((log) => (
                          <tr key={log.id}>
                            <td className="p-2.5 text-[#8C6F54] num-normal">
                              {new Date(log.createdAt).toLocaleDateString('en-IN')}
                            </td>
                            <td className="p-2.5 font-medium">{log.action}</td>
                            <td className="p-2.5 font-semibold num-normal">
                              {log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange} {log.unit}
                            </td>
                            <td className="p-2.5 num-normal">
                              {log.previousQty} → {log.newQty} {log.unit}
                            </td>
                            <td className="p-2.5 text-[#8C6F54]">{log.notes || '—'}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-[#E6D5C1]">
              <button
                type="button"
                onClick={() => {
                  const item = viewingItem;
                  setViewingItem(null);
                  openAdjustModal(item, 'in');
                }}
                className="px-4 py-2 rounded-lg bg-[#4B2E1E] text-[#F8F1E6] text-sm font-semibold hover:bg-[#382216]"
              >
                Adjust Item Count
              </button>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="px-4 py-2 rounded-lg border border-[#DEC49E] text-sm font-medium text-[#4B2E1E] hover:bg-[#FAF6F0]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
