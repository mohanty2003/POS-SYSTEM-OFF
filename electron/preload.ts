import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // ===== Business Profile =====
  getBusinessProfile: () => ipcRenderer.invoke('get-business-profile'),
  createBusinessProfile: (data: any) => ipcRenderer.invoke('create-business-profile', data),
  updateBusinessProfile: (data: any) => ipcRenderer.invoke('update-business-profile', data),
  verifyPin: (pin: string) => ipcRenderer.invoke('verify-pin', pin),
  changePin: (oldPin: string, newPin: string) => ipcRenderer.invoke('change-pin', oldPin, newPin),
  
  // Profile Password (separate from unlock PIN)
  verifyProfilePassword: (password: string) => ipcRenderer.invoke('verify-profile-password', password),
  changeProfilePassword: (oldPassword: string, newPassword: string, securityType: string) => ipcRenderer.invoke('change-profile-password', oldPassword, newPassword, securityType),
  getProfileSecurityType: () => ipcRenderer.invoke('get-profile-security-type'),

  // ===== Products =====
  getProducts: () => ipcRenderer.invoke('get-products'),
  getProductByBarcode: (barcode: string) => ipcRenderer.invoke('get-product-by-barcode', barcode),
  createProduct: (product: any) => ipcRenderer.invoke('create-product', product),
  updateProduct: (id: string, product: any) => ipcRenderer.invoke('update-product', id, product),
  deleteProduct: (id: string) => ipcRenderer.invoke('delete-product', id),
  updateProductStock: (id: string, quantity: number) => ipcRenderer.invoke('update-product-stock', id, quantity),

  // ===== Sales =====
  getSales: () => ipcRenderer.invoke('get-sales'),
  getSaleItems: (saleId: string) => ipcRenderer.invoke('get-sale-items', saleId),
  createSale: (sale: any, items: any[]) => ipcRenderer.invoke('create-sale', sale, items),
  deleteSale: (saleId: string) => ipcRenderer.invoke('delete-sale', saleId),

  // ===== Backup & Restore =====
  exportDatabase: () => ipcRenderer.invoke('export-database'),
  importDatabase: (data: string) => ipcRenderer.invoke('import-database', data),
  getBackupData: () => ipcRenderer.invoke('get-backup-data'),

  // ===== Credit Sales =====
  getCreditCustomer: (mobile: string) => ipcRenderer.invoke('get-credit-customer', mobile),
  createCreditSale: (data: any) => ipcRenderer.invoke('create-credit-sale', data),
  getCreditSales: () => ipcRenderer.invoke('get-credit-sales'),
  getCreditSaleDetails: (creditSaleId: string) => ipcRenderer.invoke('get-credit-sale-details', creditSaleId),
  getTransactionItems: (saleId: string) => ipcRenderer.invoke('get-transaction-items', saleId),
  addCreditPayment: (data: any) => ipcRenderer.invoke('add-credit-payment', data),
  deleteCreditSale: (creditSaleId: string) => ipcRenderer.invoke('delete-credit-sale', creditSaleId),
});

// Type definitions for the exposed API
export interface ElectronAPI {
  getBusinessProfile: () => Promise<any>;
  createBusinessProfile: (data: any) => Promise<any>;
  updateBusinessProfile: (data: any) => Promise<any>;
  verifyPin: (pin: string) => Promise<boolean>;
  changePin: (oldPin: string, newPin: string) => Promise<boolean>;
  
  getProducts: () => Promise<any[]>;
  getProductByBarcode: (barcode: string) => Promise<any>;
  createProduct: (product: any) => Promise<any>;
  updateProduct: (id: string, product: any) => Promise<any>;
  deleteProduct: (id: string) => Promise<any>;
  updateProductStock: (id: string, quantity: number) => Promise<any>;
  
  getSales: () => Promise<any[]>;
  getSaleItems: (saleId: string) => Promise<any[]>;
  createSale: (sale: any, items: any[]) => Promise<{ id: string }>;
  deleteSale: (saleId: string) => Promise<any>;
  
  exportDatabase: () => Promise<string>;
  importDatabase: (data: string) => Promise<boolean>;
  getBackupData: () => Promise<any>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
