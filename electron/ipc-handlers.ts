import { ipcMain } from 'electron';
import { getDatabase } from './database';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

// Simple hash function for PIN (you can use bcrypt for production)
function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

// Get current time in IST (India Standard Time - UTC+5:30)
function getISTTimestamp(): string {
  const now = new Date();
  // Format as ISO string in IST timezone
  return now.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T');
}

export function setupIpcHandlers(): void {
  const db = getDatabase();

  // ===== BUSINESS PROFILE HANDLERS =====

  ipcMain.handle('get-business-profile', () => {
    try {
      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
      return profile || null;
    } catch (error) {
      console.error('Error getting business profile:', error);
      return null;
    }
  });

  ipcMain.handle('create-business-profile', (_, data) => {
    try {
      const hashedPin = hashPin(data.pin_code);
      const hashedProfilePassword = data.profile_password ? hashPin(data.profile_password) : '';
      const profileSecurityType = data.profile_security_type || 'pin'; // 'pin' or 'password'
      const now = getISTTimestamp();
      
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO business_profile (id, business_name, owner_name, mobile_number, email, gstin, address, fssai_no, logo_url, pin_code, profile_password, profile_security_type, created_at, updated_at)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        data.business_name,
        data.owner_name,
        data.mobile_number || '',
        data.email || '',
        data.gstin || '',
        data.address,
        data.fssai_no || '',
        data.logo_url || '',
        hashedPin,
        hashedProfilePassword,
        profileSecurityType,
        now,
        now
      );
      return { success: true };
    } catch (error) {
      console.error('Error creating business profile:', error);
      throw error;
    }
  });

  ipcMain.handle('update-business-profile', (_, data) => {
    try {
      // Build dynamic update query based on provided fields
      const updates: string[] = [];
      const values: any[] = [];

      if (data.business_name !== undefined) {
        updates.push('business_name = ?');
        values.push(data.business_name);
      }
      if (data.owner_name !== undefined) {
        updates.push('owner_name = ?');
        values.push(data.owner_name);
      }
      if (data.mobile_number !== undefined) {
        updates.push('mobile_number = ?');
        values.push(data.mobile_number);
      }
      if (data.email !== undefined) {
        updates.push('email = ?');
        values.push(data.email);
      }
      if (data.gstin !== undefined) {
        updates.push('gstin = ?');
        values.push(data.gstin);
      }
      if (data.address !== undefined) {
        updates.push('address = ?');
        values.push(data.address);
      }
      if (data.fssai_no !== undefined) {
        updates.push('fssai_no = ?');
        values.push(data.fssai_no);
      }
      if (data.logo_url !== undefined) {
        updates.push('logo_url = ?');
        values.push(data.logo_url);
      }

      updates.push('updated_at = ?');
      values.push(getISTTimestamp());

      const stmt = db.prepare(`UPDATE business_profile SET ${updates.join(', ')} WHERE id = 1`);
      stmt.run(...values);
      return { success: true };
    } catch (error) {
      console.error('Error updating business profile:', error);
      throw error;
    }
  });

  ipcMain.handle('verify-pin', (_, pin) => {
    try {
      const profile = db.prepare('SELECT pin_code FROM business_profile WHERE id = 1').get() as any;
      if (!profile) return false;
      const hashedPin = hashPin(pin);
      return profile.pin_code === hashedPin;
    } catch (error) {
      console.error('Error verifying PIN:', error);
      return false;
    }
  });

  ipcMain.handle('change-pin', (_, oldPin, newPin) => {
    try {
      const profile = db.prepare('SELECT pin_code FROM business_profile WHERE id = 1').get() as any;
      if (!profile) return false;
      
      const hashedOldPin = hashPin(oldPin);
      if (profile.pin_code !== hashedOldPin) return false;
      
      const hashedNewPin = hashPin(newPin);
      db.prepare('UPDATE business_profile SET pin_code = ?, updated_at = ? WHERE id = 1').run(hashedNewPin, getISTTimestamp());
      return true;
    } catch (error) {
      console.error('Error changing PIN:', error);
      return false;
    }
  });

  // Profile Password/PIN verification (for editing profile)
  ipcMain.handle('verify-profile-password', (_, password) => {
    try {
      const profile = db.prepare('SELECT profile_password, profile_security_type, pin_code FROM business_profile WHERE id = 1').get() as any;
      if (!profile) return false;
      
      const hashedPassword = hashPin(password);
      
      // If no profile password is set, fall back to unlock PIN
      if (!profile.profile_password || profile.profile_password === '') {
        return profile.pin_code === hashedPassword;
      }
      
      return profile.profile_password === hashedPassword;
    } catch (error) {
      console.error('Error verifying profile password:', error);
      return false;
    }
  });

  // Change profile password
  ipcMain.handle('change-profile-password', (_, oldPassword, newPassword, securityType) => {
    try {
      const profile = db.prepare('SELECT profile_password, pin_code FROM business_profile WHERE id = 1').get() as any;
      if (!profile) return false;
      
      const hashedOldPassword = hashPin(oldPassword);
      
      // Verify old password (or PIN if no profile password set)
      const currentPassword = profile.profile_password || profile.pin_code;
      if (currentPassword !== hashedOldPassword) return false;
      
      const hashedNewPassword = hashPin(newPassword);
      db.prepare('UPDATE business_profile SET profile_password = ?, profile_security_type = ?, updated_at = ? WHERE id = 1')
        .run(hashedNewPassword, securityType || 'password', getISTTimestamp());
      return true;
    } catch (error) {
      console.error('Error changing profile password:', error);
      return false;
    }
  });

  // Get profile security type
  ipcMain.handle('get-profile-security-type', () => {
    try {
      const profile = db.prepare('SELECT profile_security_type, profile_password FROM business_profile WHERE id = 1').get() as any;
      if (!profile) return 'pin';
      // If no profile password is set, it uses the unlock PIN
      if (!profile.profile_password || profile.profile_password === '') {
        return 'unlock_pin';
      }
      return profile.profile_security_type || 'pin';
    } catch (error) {
      console.error('Error getting profile security type:', error);
      return 'pin';
    }
  });

  // ===== PRODUCTS HANDLERS =====

  ipcMain.handle('get-products', () => {
    try {
      return db.prepare('SELECT * FROM products ORDER BY name').all();
    } catch (error) {
      console.error('Error getting products:', error);
      return [];
    }
  });

  ipcMain.handle('get-product-by-barcode', (_, barcode) => {
    try {
      return db.prepare('SELECT * FROM products WHERE barcode = ?').get(barcode) || null;
    } catch (error) {
      console.error('Error getting product by barcode:', error);
      return null;
    }
  });

  ipcMain.handle('create-product', (_, product) => {
    try {
      const id = uuidv4();
      const stmt = db.prepare(`
        INSERT INTO products (id, name, description, price, weight, unit, stock_quantity, sku, barcode, category, image_url, is_loose)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        id,
        product.name,
        product.description || '',
        product.price,
        product.weight || 0,
        product.unit || 'kg',
        product.stock_quantity || 0,
        product.sku || '',
        product.barcode || '',
        product.category || 'General',
        product.image_url || '',
        product.is_loose ? 1 : 0
      );
      return { id, ...product, created_at: getISTTimestamp() };
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  });

  ipcMain.handle('update-product', (_, id, product) => {
    try {
      const stmt = db.prepare(`
        UPDATE products 
        SET name = ?, description = ?, price = ?, weight = ?, unit = ?, 
            stock_quantity = ?, sku = ?, barcode = ?, category = ?, image_url = ?, is_loose = ?,
            updated_at = ?
        WHERE id = ?
      `);
      stmt.run(
        product.name,
        product.description || '',
        product.price,
        product.weight || 0,
        product.unit || 'kg',
        product.stock_quantity || 0,
        product.sku || '',
        product.barcode || '',
        product.category || 'General',
        product.image_url || '',
        product.is_loose ? 1 : 0,
        getISTTimestamp(),
        id
      );
      return { success: true };
    } catch (error) {
      console.error('Error updating product:', error);
      throw error;
    }
  });

  ipcMain.handle('delete-product', (_, id) => {
    try {
      db.prepare('DELETE FROM products WHERE id = ?').run(id);
      return { success: true };
    } catch (error) {
      console.error('Error deleting product:', error);
      throw error;
    }
  });

  ipcMain.handle('update-product-stock', (_, id, quantityChange) => {
    try {
      db.prepare(`
        UPDATE products 
        SET stock_quantity = stock_quantity + ?, updated_at = ? 
        WHERE id = ?
      `).run(quantityChange, getISTTimestamp(), id);
      return { success: true };
    } catch (error) {
      console.error('Error updating product stock:', error);
      throw error;
    }
  });

  // ===== SALES HANDLERS =====

  ipcMain.handle('get-sales', () => {
    try {
      return db.prepare('SELECT * FROM sales ORDER BY created_at DESC').all();
    } catch (error) {
      console.error('Error getting sales:', error);
      return [];
    }
  });

  ipcMain.handle('get-sale-items', (_, saleId) => {
    try {
      return db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(saleId);
    } catch (error) {
      console.error('Error getting sale items:', error);
      return [];
    }
  });

  ipcMain.handle('create-sale', (_, sale, items) => {
    try {
      const saleId = uuidv4();
      const now = getISTTimestamp();

      const insertSale = db.prepare(`
        INSERT INTO sales (id, total_amount, payment_method, customer_name, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      const insertItem = db.prepare(`
        INSERT INTO sale_items (id, sale_id, product_id, product_name, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const updateStock = db.prepare(`
        UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = ? WHERE id = ?
      `);

      // Use transaction for atomicity
      const transaction = db.transaction(() => {
        insertSale.run(
          saleId,
          sale.total_amount,
          sale.payment_method || 'cash',
          sale.customer_name || '',
          sale.notes || '',
          now
        );

        for (const item of items) {
          const itemId = uuidv4();
          insertItem.run(
            itemId,
            saleId,
            item.product_id || null,
            item.product_name,
            item.quantity,
            item.unit_price,
            item.subtotal
          );

          // Update stock for all products (both packaged and loose)
          if (item.product_id) {
            updateStock.run(item.quantity, now, item.product_id);
          }
        }
      });

      transaction();
      return { id: saleId };
    } catch (error) {
      console.error('Error creating sale:', error);
      throw error;
    }
  });

  ipcMain.handle('delete-sale', (_, saleId) => {
    try {
      // First restore stock for items
      const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(saleId) as any[];
      
      const restoreStock = db.prepare(`
        UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?
      `);

      const transaction = db.transaction(() => {
        for (const item of items) {
          if (item.product_id) {
            restoreStock.run(item.quantity, item.product_id);
          }
        }
        // Delete sale (items will cascade delete)
        db.prepare('DELETE FROM sales WHERE id = ?').run(saleId);
      });

      transaction();
      return { success: true };
    } catch (error) {
      console.error('Error deleting sale:', error);
      throw error;
    }
  });

  // ===== BACKUP & RESTORE HANDLERS =====

  ipcMain.handle('get-backup-data', () => {
    try {
      const businessProfile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
      const products = db.prepare('SELECT * FROM products').all();
      const sales = db.prepare('SELECT * FROM sales').all();
      const saleItems = db.prepare('SELECT * FROM sale_items').all();

      return {
        version: '1.0',
        exportDate: getISTTimestamp(),
        businessProfile,
        products,
        sales,
        saleItems,
      };
    } catch (error) {
      console.error('Error getting backup data:', error);
      throw error;
    }
  });

  ipcMain.handle('import-database', (_, jsonData) => {
    try {
      const data = JSON.parse(jsonData);

      const transaction = db.transaction(() => {
        // Clear existing data
        db.prepare('DELETE FROM sale_items').run();
        db.prepare('DELETE FROM sales').run();
        db.prepare('DELETE FROM products').run();

        // Import products
        const insertProduct = db.prepare(`
          INSERT INTO products (id, name, description, price, weight, unit, stock_quantity, sku, barcode, category, image_url, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const product of data.products || []) {
          insertProduct.run(
            product.id,
            product.name,
            product.description,
            product.price,
            product.weight,
            product.unit,
            product.stock_quantity,
            product.sku,
            product.barcode,
            product.category,
            product.image_url,
            product.created_at,
            product.updated_at
          );
        }

        // Import sales
        const insertSale = db.prepare(`
          INSERT INTO sales (id, total_amount, payment_method, customer_name, notes, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        for (const sale of data.sales || []) {
          insertSale.run(
            sale.id,
            sale.total_amount,
            sale.payment_method,
            sale.customer_name,
            sale.notes,
            sale.created_at
          );
        }

        // Import sale items
        const insertSaleItem = db.prepare(`
          INSERT INTO sale_items (id, sale_id, product_id, product_name, quantity, unit_price, subtotal)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (const item of data.saleItems || []) {
          insertSaleItem.run(
            item.id,
            item.sale_id,
            item.product_id,
            item.product_name,
            item.quantity,
            item.unit_price,
            item.subtotal
          );
        }
      });

      transaction();
      return true;
    } catch (error) {
      console.error('Error importing database:', error);
      throw error;
    }
  });

  // ===== CREDIT SALES HANDLERS =====

  // Check if customer exists by mobile number
  ipcMain.handle('get-credit-customer', (_, mobile) => {
    try {
      const stmt = db.prepare('SELECT * FROM credit_sales WHERE customer_mobile = ?');
      return stmt.get(mobile) || null;
    } catch (error) {
      console.error('Error getting credit customer:', error);
      return null;
    }
  });

  // Create or update credit sale
  ipcMain.handle('create-credit-sale', (_, data) => {
    try {
      const transaction = db.transaction(() => {
        // Check if customer exists
        const existing = db.prepare('SELECT * FROM credit_sales WHERE customer_mobile = ?').get(data.customer_mobile) as any;
        
        let creditSaleId: string;
        
        if (existing) {
          // Update existing customer
          creditSaleId = existing.id;
          const newTotalAmount = existing.total_amount + data.total_amount;
          const newAmountPending = existing.amount_pending + data.total_amount;
          
          const updateStmt = db.prepare(`
            UPDATE credit_sales
            SET total_amount = ?,
                amount_pending = ?,
                customer_name = ?,
                customer_address = ?,
                status = 'pending',
                updated_at = ?
            WHERE id = ?
          `);
          updateStmt.run(newTotalAmount, newAmountPending, data.customer_name, data.customer_address, getISTTimestamp(), creditSaleId);
        } else {
          // Create new customer
          creditSaleId = uuidv4();
          const insertStmt = db.prepare(`
            INSERT INTO credit_sales (id, customer_name, customer_mobile, customer_address, total_amount, amount_paid, amount_pending, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `);
          insertStmt.run(
            creditSaleId,
            data.customer_name,
            data.customer_mobile,
            data.customer_address,
            data.total_amount,
            0,
            data.total_amount,
            'pending'
          );
        }
        
        // Add purchase transaction
        const transactionId = uuidv4();
        const insertTransaction = db.prepare(`
          INSERT INTO credit_transactions (id, credit_sale_id, type, amount, sale_id, created_at)
          VALUES (?, ?, 'purchase', ?, ?, ?)
        `);
        insertTransaction.run(transactionId, creditSaleId, data.total_amount, data.sale_id, getISTTimestamp());
        
        return creditSaleId;
      });
      
      const id = transaction();
      return { success: true, id };
    } catch (error) {
      console.error('Error creating credit sale:', error);
      throw error;
    }
  });

  ipcMain.handle('get-credit-sales', () => {
    try {
      const stmt = db.prepare(`
        SELECT *
        FROM credit_sales
        ORDER BY updated_at DESC
      `);
      return stmt.all();
    } catch (error) {
      console.error('Error getting credit sales:', error);
      return [];
    }
  });

  ipcMain.handle('get-credit-sale-details', (_, creditSaleId) => {
    try {
      const creditSale = db.prepare('SELECT * FROM credit_sales WHERE id = ?').get(creditSaleId) as any;
      if (!creditSale) return null;

      const transactions = db.prepare(`
        SELECT * FROM credit_transactions
        WHERE credit_sale_id = ?
        ORDER BY created_at DESC
      `).all(creditSaleId);

      return {
        ...creditSale,
        transactions
      };
    } catch (error) {
      console.error('Error getting credit sale details:', error);
      return null;
    }
  });

  // Get items for a specific purchase transaction
  ipcMain.handle('get-transaction-items', (_, saleId) => {
    try {
      const items = db.prepare(`
        SELECT * FROM sale_items
        WHERE sale_id = ?
      `).all(saleId);
      return items;
    } catch (error) {
      console.error('Error getting transaction items:', error);
      return [];
    }
  });

  ipcMain.handle('add-credit-payment', (_, data) => {
    try {
      const transaction = db.transaction(() => {
        // Get credit sale details
        const creditSale = db.prepare('SELECT * FROM credit_sales WHERE id = ?').get(data.credit_sale_id) as any;
        
        // Create a sale record for this payment (for analytics)
        const saleId = uuidv4();
        const now = getISTTimestamp();
        const insertSale = db.prepare(`
          INSERT INTO sales (id, total_amount, payment_method, customer_name, notes, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        insertSale.run(
          saleId,
          data.amount,
          data.payment_method || 'cash',
          creditSale.customer_name,
          `Credit/Borrow Sale Clearance - ${creditSale.customer_name} (${creditSale.customer_mobile})${data.notes ? ' - ' + data.notes : ''}`,
          now
        );

        // Add payment transaction
        const transactionId = uuidv4();
        const insertTransaction = db.prepare(`
          INSERT INTO credit_transactions (id, credit_sale_id, type, amount, payment_method, notes, sale_id, created_at)
          VALUES (?, ?, 'payment', ?, ?, ?, ?, ?)
        `);
        insertTransaction.run(
          transactionId,
          data.credit_sale_id,
          data.amount,
          data.payment_method || 'cash',
          data.notes || '',
          saleId,
          now
        );

        // Update credit sale
        const newAmountPaid = (creditSale.amount_paid || 0) + data.amount;
        const newAmountPending = creditSale.total_amount - newAmountPaid;
        const newStatus = newAmountPending <= 0 ? 'paid' : 'pending';

        const updateCreditSale = db.prepare(`
          UPDATE credit_sales
          SET amount_paid = ?, amount_pending = ?, status = ?, updated_at = ?
          WHERE id = ?
        `);
        updateCreditSale.run(newAmountPaid, newAmountPending, newStatus, now, data.credit_sale_id);
      });

      transaction();
      return { success: true };
    } catch (error) {
      console.error('Error adding credit payment:', error);
      throw error;
    }
  });

  ipcMain.handle('delete-credit-sale', (_, creditSaleId) => {
    try {
      const stmt = db.prepare('DELETE FROM credit_sales WHERE id = ?');
      stmt.run(creditSaleId);
      return { success: true };
    } catch (error) {
      console.error('Error deleting credit sale:', error);
      throw error;
    }
  });

  console.log('IPC handlers registered successfully');
}
