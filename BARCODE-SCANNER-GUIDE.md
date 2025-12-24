# Barcode Scanner Integration Guide

## Overview
The POS system now supports automatic barcode scanner detection across all pages. When you scan a barcode using a physical scanner, the system will automatically detect it and perform the appropriate action based on which page is currently open.

## How It Works

### Technical Implementation
- **Custom Hook**: `useBarcodeScanner` in `src/hooks/useBarcodeScanner.ts`
- **Detection Method**: Listens for rapid keyboard input (100ms threshold between keystrokes)
- **Trigger**: Activates on Enter key from scanner or auto-timeout after input stops
- **Smart Filtering**: Ignores normal typing in input fields, textareas, and contenteditable elements

### Page-Specific Behavior

#### 1. POS Page (Point of Sale)
**What happens when you scan:**
- System searches for product by barcode
- If found: Product is automatically added to cart
- Success notification shows: "Product Name added to cart"
- If not found: Error notification shows: "Product not found"

**When disabled:**
- During checkout process
- While loose item modal is open

#### 2. Inventory Page
**What happens when you scan:**

**If Add/Edit Product Modal is OPEN:**
- Barcode is automatically filled into the barcode input field
- You can continue filling other product details

**If Modal is CLOSED (main inventory view):**
- Barcode is entered into the search field
- System searches for product with that barcode
- If found: Success notification shows: "Found: Product Name"
- If not found: Info notification shows: "Product not found in inventory"

**When disabled:**
- While barcode popup is showing
- While restock modal is open

#### 3. Add Product / Edit Product
**Special Field Attribute:**
- The barcode input field has `data-barcode-input="true"` attribute
- This allows the barcode scanner to directly input into this field
- You can scan the product's barcode directly into the field while adding/editing

## Using a Barcode Scanner

### Setup
1. Connect your USB barcode scanner
2. Most scanners work as keyboard emulators (no driver needed)
3. Scanner should be configured to send "Enter" after barcode

### Operating Instructions

#### Adding Products to Cart (POS):
1. Open POS page
2. Point scanner at product barcode
3. Press trigger to scan
4. Product automatically adds to cart
5. Repeat for more products

#### Searching Inventory:
1. Open Inventory page
2. Scan product barcode
3. System automatically searches and highlights the product

#### Adding New Product with Barcode:
1. Click "Add Product" in Inventory
2. Focus on the barcode field (or it will auto-detect)
3. Scan the product's barcode
4. Barcode appears in the field
5. Fill other details and save

### Scanner Configuration
Most barcode scanners work out-of-the-box. If yours doesn't:
- Check if scanner is in "Keyboard Emulation" mode
- Ensure scanner sends "Enter" key after barcode (CR/LF suffix)
- Some scanners need to be programmed to add Enter suffix

## Features

### Auto-Detection
- No need to click into specific fields
- Scanner automatically detected when plugged in
- Works immediately on page load

### Smart Input Filtering
- Won't interfere when you're typing in other fields
- Only activates for rapid sequential keystrokes (like scanner input)
- Normal typing in forms works as expected

### Context-Aware
- Different behavior on different pages
- Disabled during modals/popups to prevent conflicts
- Visual notifications confirm actions

## Troubleshooting

### Scanner Not Working
1. **Check Connection**: Ensure USB is properly connected
2. **Test Scanner**: Scan a barcode into Notepad to verify it works
3. **Check Mode**: Scanner should be in keyboard emulation mode
4. **Verify Suffix**: Scanner must send Enter key after barcode

### Unexpected Behavior
1. **Characters Missing**: Scanner might be too fast, increase timeout in hook
2. **Duplicate Scans**: Scanner sending multiple Enter keys, check configuration
3. **Not Auto-Adding**: Check if modal/popup is open (feature disabled during popups)

### Product Not Found
- Verify product exists in database with correct barcode
- Check barcode matches exactly (no spaces, correct format)
- Add product to inventory first if new

## Advanced Configuration

### Customizing Scanner Timeout
Edit `src/hooks/useBarcodeScanner.ts`:
```typescript
timeout: 100  // Increase if scanner sends data slowly
```

### Customizing Barcode Length
Edit `src/hooks/useBarcodeScanner.ts`:
```typescript
minLength: 3   // Minimum barcode length
maxLength: 50  // Maximum barcode length
```

### Adding Scanner to Other Components
```typescript
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';

useBarcodeScanner({
  onScan: async (barcode) => {
    // Your custom logic here
  },
  enabled: true,  // or conditional
});
```

## Supported Scanner Types
- USB Barcode Scanners (Keyboard Emulation)
- Wireless Barcode Scanners (USB receiver)
- 2D/QR Code Scanners
- Any scanner that acts as keyboard input

## Notes
- Scanner must send characters faster than normal typing (100ms between chars)
- Scanner should end with Enter key for immediate trigger
- Multiple scanners can be used simultaneously
- Works with any standard barcode format (UPC, EAN, Code128, etc.)
