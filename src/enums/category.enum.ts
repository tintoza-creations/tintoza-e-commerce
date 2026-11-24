export enum ExpenseCategory {
  RAW_MATERIALS = 'Raw Materials & Plaster',
  WOOD_STRETCHER_BARS = 'Wood & Stretcher Bars',
  FRAMING = 'Framing & Float Frames',
  PACKAGING = 'Packaging & Wooden Crates',
  STUDIO_RENT = 'Studio Rent & Utilities',
  MARKETING = 'Marketing & Exhibitions',
  SHIPPING = 'Shipping & Logistics',
  OTHER = 'Other Studio Expense',
}

export type ExpenseCategoryType = ExpenseCategory | string;
