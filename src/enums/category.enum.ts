export enum ExpenseCategory {
  // Atelier Art & Craft Supplies
  CANVAS_BOARD = 'Canvas board',
  COTTON_MACRAME_THREAD = 'cotton macrame thread',
  ULLAN_NOOL = 'ullan nool',
  GLUE_GUNS = 'Glue guns',
  MACRAME_THREAD = 'Macrame Thread',
  BEADS = 'Beads',
  WOOD_STRIPS = 'Wood Strips',
  PAINTING = 'Painting',
  TEXTURE_PASTE = 'Texture Paste',
  TEXTURE_TOOL = 'Texture Tool',
  BOARD = 'Board',

  // Standard Studio Operations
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
