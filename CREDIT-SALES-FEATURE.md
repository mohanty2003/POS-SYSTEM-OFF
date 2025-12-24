# Credit/Borrow Sales Feature

## Overview
Added a complete credit sales tracking system for customers who take products on credit (borrow). This is perfect for small town shops where customers often buy now and pay later.

## Features Implemented

### 1. Database Schema
**Tables Added:**
- `credit_sales` - Main table for credit records
  - Links to sales table
  - Stores customer details (name, mobile, address)
  - Tracks total amount, amount paid, amount pending
  - Status: 'pending' or 'paid'
  
- `credit_payments` - Payment history
  - Multiple payments per credit sale
  - Payment method (cash/UPI/card)
  - Notes for each payment
  - Automatic timestamps

### 2. Point of Sale (POS) Component
**New Payment Option:**
- Added "Credit / Borrow" to payment methods
- When selected, shows customer details form:
  - Customer Name (required)
  - Mobile Number (required, 10 digits)
  - Address (required)
- Validation for all fields before checkout
- Creates both sale record and credit record automatically
- Stock is deducted immediately (even for credit sales)

### 3. Credit Management Page
**Complete Credit Tracking:**
- **Dashboard Stats:**
  - Total credit customers
  - Total pending amount (₹)
  - Number of pending credits
  
- **Filter Options:**
  - View all credits
  - View only pending
  - View only paid
  
- **Credit Cards Display:**
  - Customer name and contact
  - Address
  - Sale date
  - Total, paid, and pending amounts
  - Status badge (Pending/Paid)
  
- **Detailed View Modal:**
  - Full customer information
  - All items purchased with quantities and prices
  - Payment summary
  - Complete payment history
  - Add payment button for pending credits
  - Delete option for fully paid credits

### 4. Payment Recording
**Add Payment Modal:**
- Enter payment amount (validates against pending amount)
- Select payment method (cash/UPI/card)
- Add optional notes
- Automatically updates:
  - Amount paid
  - Amount pending
  - Status (changes to "paid" when fully settled)
  - Prevents overpayment

### 5. Navigation
- New "Credit Sales" menu item in sidebar
- CreditCard icon for easy identification
- Available from any screen

## Technical Implementation

### Files Modified/Created:
1. **electron/database.ts** - Added credit_sales and credit_payments tables
2. **electron/ipc-handlers.ts** - Added 5 IPC handlers for credit operations
3. **electron/preload.ts** - Exposed credit functions to renderer
4. **src/lib/database.ts** - Added credit wrapper functions and TypeScript types
5. **src/components/POS.tsx** - Added credit payment option with customer details form
6. **src/components/CreditManagement.tsx** - NEW! Complete credit management UI
7. **src/App.tsx** - Added Credit Management to navigation and routing

### IPC Handlers:
- `create-credit-sale` - Creates credit record
- `get-credit-sales` - Gets all credit sales with sale dates
- `get-credit-sale-details` - Gets credit with items and payment history
- `add-credit-payment` - Records payment and updates amounts
- `delete-credit-sale` - Removes paid credit records

## How to Use

### For Store Employees:
1. **Making a Credit Sale:**
   - Scan products as normal
   - Click "Checkout & Print"
   - Select "Credit / Borrow" as payment method
   - Fill in customer details (name, mobile, address)
   - Complete sale

2. **Recording Payments:**
   - Go to "Credit Sales" page
   - Click on customer card to view details
   - Click "Add Payment" button
   - Enter amount received and payment method
   - System automatically tracks remaining balance

3. **Viewing Credit Status:**
   - Use filter tabs (All/Pending/Paid)
   - See total pending amount at top
   - Each card shows current balance

4. **Clearing Records:**
   - Once credit is fully paid, status changes to "Paid"
   - Owner can delete paid records to clean up the list

## Data Integrity
- All operations use database transactions
- Credit amounts automatically calculated and updated
- Cannot add payment more than pending amount
- Stock deducted at sale time (not payment time)
- Complete audit trail with timestamps

## Benefits for Small Town Shops
- Track who owes money without pen and paper
- Customer contact info readily available
- See payment history for each customer
- Know total outstanding credit at a glance
- Professional system that builds customer trust
- Easy to use for employees

## Future Enhancements (Optional)
- SMS reminders for pending credits
- Print credit statement for customer
- Set credit limits per customer
- Partial payment receipts
- Credit aging reports (30/60/90 days overdue)
