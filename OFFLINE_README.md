# POS System - Offline Desktop Application

A fully offline Point of Sale system built with Electron, React, TypeScript, and SQLite.

## Features

- **100% Offline** - No internet connection required
- **Local Database** - All data stored securely on your computer
- **PIN Protection** - Secure access with a PIN code
- **Product Management** - Full inventory management with barcode support
- **Sales Tracking** - Complete sales history and reports
- **Receipt Printing** - Print receipts with your business details
- **GST Support** - Automatic GST calculation (CGST + SGST)

## Installation for Development

### Prerequisites

- Node.js 18 or higher
- npm 9 or higher
- Windows 10/11 (for building Windows installer)

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Rebuild native modules for Electron:**
   ```bash
   npm run rebuild
   ```

3. **Run in development mode:**
   ```bash
   npm run electron:dev
   ```

## Building the Installer

To create a Windows installer (.exe):

```bash
npm run electron:build
```

The installer will be created in the `release/` folder as `POS-System-Setup-1.0.0.exe`.

## Project Structure

```
POS-SYSTEM-off/
├── electron/                # Electron main process files
│   ├── main.ts             # Main Electron process
│   ├── preload.ts          # Preload script (IPC bridge)
│   ├── database.ts         # SQLite database initialization
│   └── ipc-handlers.ts     # IPC handlers for database operations
├── src/                    # React application
│   ├── components/         # React components
│   │   ├── Auth.tsx       # PIN login screen
│   │   ├── Dashboard.tsx  # Dashboard
│   │   ├── Inventory.tsx  # Inventory management
│   │   ├── POS.tsx        # Point of Sale
│   │   └── Sales.tsx      # Sales reports
│   ├── contexts/
│   │   └── AuthContext.tsx # Authentication context
│   ├── lib/
│   │   └── database.ts    # Database wrapper for renderer
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── vite.config.ts
├── tsconfig.json
└── tsconfig.electron.json
```

## First Time Setup

When you first launch the application:

1. Enter your business details:
   - Business Name
   - Owner Name
   - Address
   - GSTIN (optional)
   - FSSAI Number (optional)
   - Logo URL (optional)

2. Create a PIN code (4-6 digits)

3. You're ready to start using the POS system!

## Data Storage

All data is stored locally in SQLite database at:
- Windows: `%APPDATA%/pos-system-offline/pos-database.db`

## Backup & Restore

The application supports backup and restore functionality. You can export your data as JSON and import it later.

## Troubleshooting

### "better-sqlite3 was compiled against a different Node.js version"

Run the rebuild command:
```bash
npm run rebuild
```

### Application won't start

Try deleting `node_modules` and reinstalling:
```bash
Remove-Item -Recurse -Force node_modules
npm install
npm run rebuild
```

## License

MIT
