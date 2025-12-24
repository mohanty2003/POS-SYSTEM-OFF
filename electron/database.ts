import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import fs from 'fs';

let db: Database.Database | null = null;

export function initDatabase(): Database.Database {
  // In production, use userData directory (writable); in dev, use project folder
  let dataDir: string;
  
  if (app.isPackaged) {
    // Production: use app's userData directory (e.g., C:\Users\...\AppData\Roaming\POS System)
    dataDir = path.join(app.getPath('userData'), 'data');
  } else {
    // Development: use project's data folder
    const projectRoot = path.join(__dirname, '..');
    dataDir = path.join(projectRoot, 'data');
  }
  
  // Create data directory if it doesn't exist
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  
  const dbPath = path.join(dataDir, 'pos-database.db');

  console.log('Database path:', dbPath);

  // Create database connection
  db = new Database(dbPath);

  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Create tables
  createTables();

  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

function createTables(): void {
  if (!db) return;

  // Business profile table (single row - one business per installation)
  db.exec(`
    CREATE TABLE IF NOT EXISTS business_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      business_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      mobile_number TEXT DEFAULT '',
      email TEXT DEFAULT '',
      gstin TEXT DEFAULT '',
      address TEXT NOT NULL,
      fssai_no TEXT DEFAULT '',
      logo_url TEXT DEFAULT '',
      pin_code TEXT NOT NULL,
      profile_password TEXT DEFAULT '',
      profile_security_type TEXT DEFAULT 'pin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Add profile_password column if it doesn't exist (for existing databases)
  try {
    db.exec(`ALTER TABLE business_profile ADD COLUMN profile_password TEXT DEFAULT ''`);
  } catch (e) {
    // Column already exists, ignore
  }
  try {
    db.exec(`ALTER TABLE business_profile ADD COLUMN profile_security_type TEXT DEFAULT 'pin'`);
  } catch (e) {
    // Column already exists, ignore
  }
  try {
    db.exec(`ALTER TABLE business_profile ADD COLUMN mobile_number TEXT DEFAULT ''`);
  } catch (e) {
    // Column already exists, ignore
  }
  try {
    db.exec(`ALTER TABLE business_profile ADD COLUMN email TEXT DEFAULT ''`);
  } catch (e) {
    // Column already exists, ignore
  }

  // Products table
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      weight REAL DEFAULT 0,
      unit TEXT DEFAULT 'kg',
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      sku TEXT DEFAULT '',
      barcode TEXT UNIQUE NOT NULL,
      category TEXT DEFAULT 'General',
      image_url TEXT DEFAULT '',
      is_loose BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Add is_loose column if it doesn't exist (for existing databases)
  try {
    db.exec(`ALTER TABLE products ADD COLUMN is_loose BOOLEAN DEFAULT 0`);
  } catch (e) {
    // Column already exists, ignore
  }

  // Sales table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id TEXT PRIMARY KEY,
      total_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      customer_name TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Sale items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id TEXT PRIMARY KEY,
      sale_id TEXT NOT NULL,
      product_id TEXT,
      product_name TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    )
  `);

  // Credit sales table (one record per customer)
  db.exec(`
    CREATE TABLE IF NOT EXISTS credit_sales (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_mobile TEXT NOT NULL UNIQUE,
      customer_address TEXT NOT NULL,
      total_amount REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      amount_pending REAL NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Credit transactions table (track both purchases and payments)
  db.exec(`
    CREATE TABLE IF NOT EXISTS credit_transactions (
      id TEXT PRIMARY KEY,
      credit_sale_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('purchase', 'payment')),
      amount REAL NOT NULL DEFAULT 0,
      sale_id TEXT,
      payment_method TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (credit_sale_id) REFERENCES credit_sales(id) ON DELETE CASCADE,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL
    )
  `);

  // Drop old credit_payments table if exists and migrate
  try {
    db.exec(`DROP TABLE IF EXISTS credit_payments`);
  } catch (e) {
    // Table doesn't exist
  }

  // Create indexes for better performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
    CREATE INDEX IF NOT EXISTS idx_credit_sales_status ON credit_sales(status);
    CREATE INDEX IF NOT EXISTS idx_credit_sales_customer_mobile ON credit_sales(customer_mobile);
    CREATE INDEX IF NOT EXISTS idx_credit_transactions_credit_sale_id ON credit_transactions(credit_sale_id);
    CREATE INDEX IF NOT EXISTS idx_credit_transactions_type ON credit_transactions(type);
  `);

  console.log('Database tables created successfully');
}
