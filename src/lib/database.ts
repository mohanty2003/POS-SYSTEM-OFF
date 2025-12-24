// Types for the POS System - Offline Version

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  weight: number;
  unit: string;
  stock_quantity: number;
  sku: string;
  barcode: string;
  category: string;
  image_url: string;
  is_loose?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  total_amount: number;
  payment_method: string;
  customer_name: string;
  notes: string;
  created_at: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface BusinessProfile {
  id: number;
  business_name: string;
  owner_name: string;
  mobile_number: string;
  email: string;
  gstin: string;
  address: string;
  fssai_no: string;
  logo_url: string;
  pin_code?: string;
  profile_password?: string;
  profile_security_type?: 'pin' | 'password' | 'unlock_pin';
  created_at: string;
  updated_at: string;
}

// Declare the electron API types
declare global {
  interface Window {
    electronAPI: {
      // Business Profile
      getBusinessProfile: () => Promise<BusinessProfile | null>;
      createBusinessProfile: (data: Partial<BusinessProfile> & { pin_code: string; profile_password?: string; profile_security_type?: string }) => Promise<{ success: boolean }>;
      updateBusinessProfile: (data: Partial<BusinessProfile>) => Promise<{ success: boolean }>;
      verifyPin: (pin: string) => Promise<boolean>;
      changePin: (oldPin: string, newPin: string) => Promise<boolean>;
      
      // Profile Password (separate from unlock PIN)
      verifyProfilePassword: (password: string) => Promise<boolean>;
      changeProfilePassword: (oldPassword: string, newPassword: string, securityType: string) => Promise<boolean>;
      getProfileSecurityType: () => Promise<'pin' | 'password' | 'unlock_pin'>;

      // Products
      getProducts: () => Promise<Product[]>;
      getProductByBarcode: (barcode: string) => Promise<Product | null>;
      createProduct: (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => Promise<Product>;
      updateProduct: (id: string, product: Partial<Product>) => Promise<{ success: boolean }>;
      deleteProduct: (id: string) => Promise<{ success: boolean }>;
      updateProductStock: (id: string, quantity: number) => Promise<{ success: boolean }>;

      // Sales
      getSales: () => Promise<Sale[]>;
      getSaleItems: (saleId: string) => Promise<SaleItem[]>;
      createSale: (sale: Omit<Sale, 'id' | 'created_at'>, items: Omit<SaleItem, 'id'>[]) => Promise<{ id: string }>;
      deleteSale: (saleId: string) => Promise<{ success: boolean }>;

      // Credit Sales
      getCreditCustomer: (mobile: string) => Promise<any>;
      createCreditSale: (data: any) => Promise<{ success: boolean; id: string }>;
      getCreditSales: () => Promise<any[]>;
      getCreditSaleDetails: (creditSaleId: string) => Promise<any>;
      getTransactionItems: (saleId: string) => Promise<any[]>;
      addCreditPayment: (data: any) => Promise<{ success: boolean }>;
      deleteCreditSale: (creditSaleId: string) => Promise<{ success: boolean }>;

      // Backup & Restore
      exportDatabase: () => Promise<string>;
      importDatabase: (data: string) => Promise<boolean>;
      getBackupData: () => Promise<any>;
    };
  }
}

// Database wrapper functions that call the Electron IPC handlers
const checkElectronAPI = () => {
  if (!window.electronAPI) {
    console.error('electronAPI is not available! Make sure you are running in Electron.');
    throw new Error('electronAPI not available');
  }
};

export const db = {
  // ===== Products =====
  async getProducts(): Promise<Product[]> {
    checkElectronAPI();
    return window.electronAPI.getProducts();
  },

  async getProductByBarcode(barcode: string): Promise<Product | null> {
    return window.electronAPI.getProductByBarcode(barcode);
  },

  async createProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Promise<Product> {
    return window.electronAPI.createProduct(product);
  },

  async updateProduct(id: string, product: Partial<Product>): Promise<void> {
    await window.electronAPI.updateProduct(id, product);
  },

  async deleteProduct(id: string): Promise<void> {
    await window.electronAPI.deleteProduct(id);
  },

  async updateProductStock(id: string, quantityChange: number): Promise<void> {
    await window.electronAPI.updateProductStock(id, quantityChange);
  },

  // ===== Sales =====
  async getSales(): Promise<Sale[]> {
    return window.electronAPI.getSales();
  },

  async getSaleItems(saleId: string): Promise<SaleItem[]> {
    return window.electronAPI.getSaleItems(saleId);
  },

  async createSale(sale: Omit<Sale, 'id' | 'created_at'>, items: Omit<SaleItem, 'id'>[]): Promise<string> {
    const result = await window.electronAPI.createSale(sale, items);
    return result.id;
  },

  async deleteSale(saleId: string): Promise<void> {
    await window.electronAPI.deleteSale(saleId);
  },

  // ===== Business Profile =====
  async getBusinessProfile(): Promise<BusinessProfile | null> {
    return window.electronAPI.getBusinessProfile();
  },

  async createBusinessProfile(data: Partial<BusinessProfile> & { pin_code: string }): Promise<void> {
    await window.electronAPI.createBusinessProfile(data);
  },

  async updateBusinessProfile(data: Partial<BusinessProfile>): Promise<void> {
    await window.electronAPI.updateBusinessProfile(data);
  },

  async verifyPin(pin: string): Promise<boolean> {
    return window.electronAPI.verifyPin(pin);
  },

  async changePin(oldPin: string, newPin: string): Promise<boolean> {
    return window.electronAPI.changePin(oldPin, newPin);
  },

  // Profile Password (separate from unlock PIN)
  async verifyProfilePassword(password: string): Promise<boolean> {
    return window.electronAPI.verifyProfilePassword(password);
  },

  async changeProfilePassword(oldPassword: string, newPassword: string, securityType: string): Promise<boolean> {
    return window.electronAPI.changeProfilePassword(oldPassword, newPassword, securityType);
  },

  async getProfileSecurityType(): Promise<'pin' | 'password' | 'unlock_pin'> {
    return window.electronAPI.getProfileSecurityType();
  },

  // ===== Backup & Restore =====
  async getBackupData(): Promise<any> {
    return window.electronAPI.getBackupData();
  },

  async importDatabase(jsonData: string): Promise<boolean> {
    return window.electronAPI.importDatabase(jsonData);
  },

  // ===== Credit Sales =====
  async getCreditCustomer(mobile: string): Promise<any> {
    return window.electronAPI.getCreditCustomer(mobile);
  },

  async createCreditSale(data: any): Promise<{ success: boolean; id: string }> {
    return window.electronAPI.createCreditSale(data);
  },

  async getCreditSales(): Promise<any[]> {
    return window.electronAPI.getCreditSales();
  },

  async getCreditSaleDetails(creditSaleId: string): Promise<any> {
    return window.electronAPI.getCreditSaleDetails(creditSaleId);
  },

  async getTransactionItems(saleId: string): Promise<any[]> {
    return window.electronAPI.getTransactionItems(saleId);
  },

  async addCreditPayment(data: any): Promise<{ success: boolean }> {
    return window.electronAPI.addCreditPayment(data);
  },

  async deleteCreditSale(creditSaleId: string): Promise<{ success: boolean }> {
    return window.electronAPI.deleteCreditSale(creditSaleId);
  },
};
