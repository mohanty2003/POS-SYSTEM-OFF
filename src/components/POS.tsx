import { useState, useEffect, useRef, useMemo } from 'react';
import { db, Product } from '../lib/database';
import { useAuth } from '../contexts/AuthContext';
import { Scan, Plus, Minus, Trash2, ShoppingCart, Printer, X, Search, Scale, CreditCard } from 'lucide-react';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';

interface CartItem extends Product {
  cartQuantity: number;
  isLooseItem?: boolean;
}

export default function POS() {
  const { businessProfile } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [creditCustomer, setCreditCustomer] = useState({
    name: '',
    mobile: '',
    address: '',
    existingCustomer: false,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showLooseItemModal, setShowLooseItemModal] = useState(false);
  const [looseItem, setLooseItem] = useState({
    name: '',
    price: '',
    quantity: '',
    unit: 'kg',
  });
  const [looseProductForCart, setLooseProductForCart] = useState<Product | null>(null);
  const [looseProductSearch, setLooseProductSearch] = useState('');
  const [showLooseProductSuggestions, setShowLooseProductSuggestions] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const [animatedItems, setAnimatedItems] = useState<Map<string, 'increase' | 'decrease'>>(new Map());
  const [errorNotification, setErrorNotification] = useState<string>('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);

  useEffect(() => {
    barcodeInputRef.current?.focus();
    loadProducts();
  }, []);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node) &&
          barcodeInputRef.current && !barcodeInputRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Barcode scanner integration - auto-add product to cart when scanned
  useBarcodeScanner({
    onScan: async (scannedBarcode) => {
      try {
        const product = await db.getProductByBarcode(scannedBarcode);
        if (product) {
          addToCart(product);
          setNotification({ type: 'success', message: `${product.name} added to cart` });
          setTimeout(() => setNotification(null), 3000);
        } else {
          setNotification({ type: 'error', message: 'Product not found' });
          setTimeout(() => setNotification(null), 3000);
        }
      } catch (error) {
        console.error('Error scanning barcode:', error);
        setNotification({ type: 'error', message: 'Error scanning product' });
        setTimeout(() => setNotification(null), 3000);
      }
    },
    enabled: !showCheckout && !showLooseItemModal,
  });

  const loadProducts = async () => {
    try {
      const data = await db.getProducts();
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  // Filter products based on search term (name, barcode, sku, description, or category)
  // Exclude loose products - they can only be added through "Add Loose Item" modal
  const filteredProducts = useMemo(() => {
    if (!barcode.trim()) return [];
    const searchTerm = barcode.toLowerCase().trim();
    return products.filter(product =>
      !product.is_loose &&
      (product.name.toLowerCase().includes(searchTerm) ||
      product.barcode.toLowerCase().includes(searchTerm) ||
      product.sku.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm))
    ).slice(0, 8); // Limit to 8 suggestions
  }, [barcode, products]);

  // Filter loose products for the loose item modal
  const filteredLooseProducts = useMemo(() => {
    if (!looseProductSearch.trim()) return [];
    const searchTerm = looseProductSearch.toLowerCase().trim();
    return products.filter(product =>
      product.is_loose &&
      (product.name.toLowerCase().includes(searchTerm) ||
       product.description.toLowerCase().includes(searchTerm) ||
       product.category.toLowerCase().includes(searchTerm))
    ).slice(0, 5); // Limit to 5 suggestions
  }, [looseProductSearch, products]);

  const selectLooseProduct = (product: Product) => {
    setLooseProductForCart(product);
    setLooseProductSearch('');
    setShowLooseProductSuggestions(false);
    setLooseItem({ 
      name: product.name,
      price: product.price.toString(),
      quantity: '',
      unit: 'kg'
    });
  };

  const scanProduct = async () => {
    if (!barcode.trim()) return;

    setLoading(true);
    try {
      const data = await db.getProductByBarcode(barcode.trim());

      if (data) {
        addToCart(data);
        setBarcode('');
      } else {
        setErrorNotification('Product not found. Please check the barcode.');
        setTimeout(() => setErrorNotification(''), 3000);
        setBarcode('');
      }
    } catch (error) {
      console.error('Error scanning product:', error);
      setErrorNotification('Error scanning product.');
      setTimeout(() => setErrorNotification(''), 3000);
    } finally {
      setLoading(false);
      setTimeout(() => barcodeInputRef.current?.focus(), 100);
    }
  };

  const addToCart = (product: Product) => {
    // If it's a loose product, show weight input modal
    if (product.is_loose) {
      setLooseProductForCart(product);
      setShowLooseItemModal(true);
      setBarcode('');
      return;
    }

    const existingItem = cart.find(item => item.id === product.id);

    if (existingItem) {
      if (existingItem.cartQuantity >= product.stock_quantity) {
        setNotification({ type: 'warning', message: 'Not enough stock available.' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, cartQuantity: item.cartQuantity + 1 }
          : item
      ));
    } else {
      if (product.stock_quantity < 1) {
        setNotification({ type: 'error', message: 'Product out of stock.' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }
      setCart([...cart, { ...product, cartQuantity: 1 }]);
    }
  };

  const updateQuantity = (productId: string, change: number) => {
    const item = cart.find(item => item.id === productId);
    if (!item) return;

    const newQuantity = item.cartQuantity + change;

    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    if (newQuantity > item.stock_quantity) {
      setNotification({ type: 'warning', message: 'Not enough stock available.' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    // Trigger animation based on direction
    const direction = change > 0 ? 'increase' : 'decrease';
    setAnimatedItems(prev => new Map(prev).set(productId, direction));
    setTimeout(() => {
      setAnimatedItems(prev => {
        const next = new Map(prev);
        next.delete(productId);
        return next;
      });
    }, 600);

    setCart(cart.map(item =>
      item.id === productId
        ? { ...item, cartQuantity: newQuantity }
        : item
    ));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const addLooseItemToCart = () => {
    if (!looseProductForCart) {
      // Old manual loose item entry
      if (!looseItem.name.trim() || !looseItem.price || !looseItem.quantity) {
        setNotification({ type: 'warning', message: 'Please fill in all fields' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }

      const price = parseFloat(looseItem.price);
      const quantity = parseFloat(looseItem.quantity);

      if (isNaN(price) || isNaN(quantity) || price <= 0 || quantity <= 0) {
        setNotification({ type: 'error', message: 'Please enter valid price and quantity' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }

      // Create a loose item with a unique ID
      const looseCartItem: CartItem = {
        id: `loose-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: looseItem.name.trim(),
        description: `Loose item - ${quantity} ${looseItem.unit}`,
        price: price,
        weight: quantity,
        unit: looseItem.unit,
        stock_quantity: 9999, // Unlimited for loose items
        sku: '',
        barcode: '',
        category: 'Loose Items',
        image_url: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        cartQuantity: 1,
        isLooseItem: true,
      };

      setCart([...cart, looseCartItem]);
      setShowLooseItemModal(false);
      setLooseItem({ name: '', price: '', quantity: '', unit: 'kg' });
      return;
    }

    // New: Adding loose product from inventory
    const weight = parseFloat(parseFloat(looseItem.quantity).toFixed(2)); // Round to 2 decimal places
    if (isNaN(weight) || weight <= 0) {
      setNotification({ type: 'warning', message: 'Please enter a valid weight' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    if (weight > looseProductForCart.stock_quantity) {
      setNotification({ type: 'warning', message: `Not enough stock available. Available: ${looseProductForCart.stock_quantity.toFixed(2)} kg` });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    // Check if this loose product already exists in cart
    const existingItem = cart.find(item => item.id === looseProductForCart.id);
    
    if (existingItem) {
      const newQuantity = existingItem.cartQuantity + weight;
      if (newQuantity > looseProductForCart.stock_quantity) {
        setNotification({ type: 'warning', message: 'Not enough stock available.' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }
      setCart(cart.map(item =>
        item.id === looseProductForCart.id
          ? { ...item, cartQuantity: newQuantity }
          : item
      ));
    } else {
      setCart([...cart, { ...looseProductForCart, cartQuantity: weight }]);
    }

    setShowLooseItemModal(false);
    setLooseItem({ name: '', price: '', quantity: '', unit: 'kg' });
    setLooseProductForCart(null);
  };

  // MRP already includes 18% GST, so we calculate backwards
  // Base Price = MRP / 1.18
  const calculateBasePrice = () => {
    return cart.reduce((total, item) => total + ((item.price / 1.18) * item.cartQuantity), 0);
  };

  // For display: Total MRP (what customer pays)
  const calculateMRPTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.cartQuantity), 0);
  };

  const calculateSGST = () => {
    return calculateBasePrice() * 0.09; // 9% SGST
  };

  const calculateCGST = () => {
    return calculateBasePrice() * 0.09; // 9% CGST
  };

  const calculateTotal = () => {
    return calculateMRPTotal(); // Total = MRP (GST already included)
  };

  const handleMobileChange = async (mobile: string) => {
    setCreditCustomer({ ...creditCustomer, mobile });
    
    if (mobile.length === 10) {
      try {
        const existing = await db.getCreditCustomer(mobile);
        if (existing) {
          setCreditCustomer({
            name: existing.customer_name,
            mobile: existing.customer_mobile,
            address: existing.customer_address,
            existingCustomer: true,
          });
        } else {
          setCreditCustomer({
            ...creditCustomer,
            mobile,
            existingCustomer: false,
          });
        }
      } catch (error) {
        console.error('Error checking customer:', error);
      }
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setNotification({ type: 'warning', message: 'Cart is empty.' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    // Validate credit customer details
    if (paymentMethod === 'credit') {
      if (!creditCustomer.name.trim() || !creditCustomer.mobile.trim() || !creditCustomer.address.trim()) {
        setNotification({ type: 'warning', message: 'Please fill in all customer details for credit sale.' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }
      if (creditCustomer.mobile.length !== 10 || !/^\d+$/.test(creditCustomer.mobile)) {
        setNotification({ type: 'error', message: 'Please enter a valid 10-digit mobile number.' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }
    }

    setLoading(true);
    try {
      const totalAmount = calculateTotal();

      // Prepare sale data
      const saleData = {
        total_amount: totalAmount,
        payment_method: paymentMethod,
        customer_name: paymentMethod === 'credit' ? creditCustomer.name : customerName,
        notes: '',
      };

      // Prepare sale items
      const saleItems = cart.map(item => ({
        sale_id: '', // Will be set by the database
        product_id: item.isLooseItem ? null : item.id,
        product_name: item.isLooseItem ? `${item.name} (Loose)` : item.name,
        quantity: item.cartQuantity,
        unit_price: item.price,
        subtotal: item.price * item.cartQuantity,
        isLooseItem: item.isLooseItem,
      }));


      // Create sale with items (stock update handled by database)
      const saleId = await db.createSale(saleData, saleItems);

      // If payment method is credit, create credit record
      if (paymentMethod === 'credit') {
        await db.createCreditSale({
          sale_id: saleId,
          customer_name: creditCustomer.name,
          customer_mobile: creditCustomer.mobile,
          customer_address: creditCustomer.address,
          total_amount: totalAmount,
          amount_paid: 0,
          amount_pending: totalAmount,
        });
      }

      const createdAt = new Date().toISOString();
      printReceipt(saleId, createdAt);

      // Reload products to get updated stock
      await loadProducts();

      setCart([]);
      setCustomerName('');
      setCreditCustomer({ name: '', mobile: '', address: '', existingCustomer: false });
      setPaymentMethod('cash');
      setShowCheckout(false);
      setNotification({ type: 'success', message: 'Sale completed successfully!' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      console.error('Error processing sale:', error);
      setNotification({ type: 'error', message: 'Error processing sale. Please try again.' });
      setTimeout(() => setNotification(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  const printReceipt = (saleId: string, date: string) => {
    const printWindow = window.open('', '_blank', 'width=450,height=600');
    if (!printWindow) {
      setNotification({ type: 'info', message: 'Please allow popups to print receipts' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    const receiptHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${saleId}</title>
          <style>
            @page {
              size: 3in auto;
              margin: 0;
            }
            body {
              font-family: 'Courier New', monospace;
              width: 3in;
              margin: 0;
              padding: 5mm;
              font-size: 11px;
            }
            h1 {
              text-align: center;
              font-size: 16px;
              margin: 4px 0;
            }
            p {
              margin: 3px 0;
              font-size: 10px;
            }
            .header {
              text-align: center;
              border-bottom: 1px dashed #000;
              padding-bottom: 6px;
              margin-bottom: 6px;
            }
            .item {
              display: flex;
              justify-content: space-between;
              margin: 4px 0;
              font-size: 10px;
            }
            .total {
              border-top: 1px dashed #000;
              margin-top: 6px;
              padding-top: 6px;
              font-weight: bold;
              font-size: 11px;
            }
            .footer {
              text-align: center;
              margin-top: 10px;
              padding-top: 6px;
              border-top: 1px dashed #000;
              font-size: 9px;
            }
            @media print {
              body { 
                margin: 0; 
                padding: 3mm;
              }
              button {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${businessProfile?.logo_url ? `<img src="${businessProfile.logo_url}" alt="Logo" style="max-height: 40px; max-width: 100%; margin: 0 auto 4px; display: block;" onerror="this.style.display='none'" />` : ''}
            <h1>${businessProfile?.business_name || 'RECEIPT'}</h1>
            ${businessProfile?.address ? `<p style="font-size: 9px;">${businessProfile.address}</p>` : ''}
            ${businessProfile?.gstin ? `<p style="font-size: 9px;">GSTIN: ${businessProfile.gstin}</p>` : ''}
            ${businessProfile?.fssai_no ? `<p style="font-size: 9px;">FSSAI: ${businessProfile.fssai_no}</p>` : ''}
            <p style="font-weight: bold; margin: 6px 0 4px;">TAX INVOICE</p>
            <p style="font-size: 9px;">${new Date(date).toLocaleString()}</p>
            <p style="font-size: 9px;">Bill #: ${saleId.substring(0, 8)}</p>
            ${(paymentMethod === 'credit' ? creditCustomer.name : customerName) ? `<p style="font-size: 9px;">Customer: ${paymentMethod === 'credit' ? creditCustomer.name : customerName}</p>` : ''}
          </div>

          <div class="items">
            ${cart.map(item => `
              <div class="item">
                <span style="flex: 1;">${item.isLooseItem ? `${item.name} (L)` : item.name} x${item.cartQuantity}</span>
                <span>₹${(item.price * item.cartQuantity).toFixed(2)}</span>
              </div>
              <div style="font-size: 8px; color: #666; margin-left: 5px;">
                @ ₹${item.price.toFixed(2)} ${item.isLooseItem ? 'per unit' : 'each'}
              </div>
            `).join('')}
          </div>

          <div class="total">
            <div class="item">
              <span>MRP Total</span>
              <span>₹${calculateMRPTotal().toFixed(2)}</span>
            </div>
            <div style="font-size: 8px; color: #666; text-align: center; margin: 3px 0;">
              (Inclusive of GST)
            </div>
            <div class="item" style="font-size: 9px; color: #666;">
              <span>Base Price</span>
              <span>₹${calculateBasePrice().toFixed(2)}</span>
            </div>
            <div class="item" style="font-size: 9px;">
              <span>SGST (9%)</span>
              <span>₹${calculateSGST().toFixed(2)}</span>
            </div>
            <div class="item" style="font-size: 9px;">
              <span>CGST (9%)</span>
              <span>₹${calculateCGST().toFixed(2)}</span>
            </div>
            <div class="item" style="margin-top: 4px; font-size: 13px; font-weight: bold;">
              <span>TOTAL</span>
              <span>₹${calculateTotal().toFixed(2)}</span>
            </div>
            <div class="item" style="font-size: 10px;">
              <span>Payment</span>
              <span>${paymentMethod === 'credit' ? 'CREDIT' : paymentMethod.toUpperCase()}</span>
            </div>
            ${paymentMethod === 'credit' ? `
              <div style="margin-top: 6px; padding: 4px; background: #f9f9f9; border: 1px dashed #000; font-size: 9px;">
                <div style="margin: 2px 0;"><strong>Credit Sale</strong></div>
                <div style="margin: 1px 0;">${creditCustomer.name}</div>
                <div style="margin: 1px 0;">${creditCustomer.mobile}</div>
                <div style="margin: 1px 0; word-wrap: break-word;">${creditCustomer.address}</div>
                <div style="margin: 4px 0 0; font-weight: bold;">Due: ₹${calculateTotal().toFixed(2)}</div>
              </div>
            ` : ''}
          </div>

          <div class="footer">
            <p>Thank you for your business!</p>
            <p style="margin-top: 6px;">
              <button onclick="window.print()" style="padding: 5px 10px; background: #000; color: #fff; border: none; border-radius: 3px; cursor: pointer; font-size: 10px;">Print</button>
              <button onclick="window.close()" style="padding: 5px 10px; background: #666; color: #fff; border: none; border-radius: 3px; cursor: pointer; font-size: 10px; margin-left: 5px;">Close</button>
            </p>
          </div>

          <script>
            window.onload = () => {
              // Wait for images to load
              const images = document.getElementsByTagName('img');
              if (images.length > 0) {
                let loaded = 0;
                const checkLoaded = () => {
                  loaded++;
                  if (loaded === images.length) {
                    setTimeout(() => window.print(), 300);
                  }
                };
                for (let i = 0; i < images.length; i++) {
                  if (images[i].complete) {
                    checkLoaded();
                  } else {
                    images[i].addEventListener('load', checkLoaded);
                    images[i].addEventListener('error', checkLoaded);
                  }
                }
              } else {
                // No images, print immediately
                setTimeout(() => window.print(), 300);
              }
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(receiptHtml);
    printWindow.document.close();
  };

  return (
    <div className="grid grid-cols-3 gap-6">
      {/* Error Notification Toast */}
      {errorNotification && (
        <div className="fixed top-4 right-4 z-50 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-slide-in">
          <X className="w-5 h-5" />
          <span>{errorNotification}</span>
        </div>
      )}
      
      {/* General Notification Toast */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          notification.type === 'warning' ? 'bg-amber-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-2">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="col-span-2">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Scan Products</h2>

          <div className="flex gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                ref={barcodeInputRef}
                type="text"
                value={barcode}
                onChange={(e) => {
                  setBarcode(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    if (filteredProducts.length === 1) {
                      // If exactly one match, add it directly
                      addToCart(filteredProducts[0]);
                      setBarcode('');
                      setShowSuggestions(false);
                    } else {
                      scanProduct();
                    }
                  }
                }}
                placeholder="Search by name, barcode, or SKU..."
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                disabled={loading}
              />
              
              {/* Product Suggestions Dropdown */}
              {showSuggestions && filteredProducts.length > 0 && (
                <div 
                  ref={suggestionsRef}
                  className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-80 overflow-y-auto"
                >
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => {
                        addToCart(product);
                        setBarcode('');
                        setShowSuggestions(false);
                        barcodeInputRef.current?.focus();
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-slate-50 border-b border-slate-100 last:border-b-0 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">{product.name}</p>
                          <p className="text-sm text-slate-500">
                            {product.barcode} • {product.category}
                          </p>
                        </div>
                        <div className="text-right ml-4">
                          <p className="font-semibold text-slate-900">₹{product.price.toFixed(2)}</p>
                          <p className={`text-xs ${product.stock_quantity <= 10 ? 'text-red-500' : 'text-green-600'}`}>
                            {product.stock_quantity} in stock
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={scanProduct}
              disabled={loading || !barcode.trim()}
              className="px-6 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Scan className="w-5 h-5" />
              Scan
            </button>
            <button
              onClick={() => setShowLooseItemModal(true)}
              className="px-6 py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors flex items-center gap-2"
            >
              <Scale className="w-5 h-5" />
              Loose Item
            </button>
          </div>

          <div className="space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-lg">
                <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Cart is empty. Scan products to add them.</p>
              </div>
            ) : (
              cart.map((item) => (
                <div 
                  key={item.id} 
                  className={`relative overflow-hidden flex items-center justify-between p-4 rounded-lg transition-all duration-300 ${item.isLooseItem ? 'bg-amber-50 border border-amber-200' : 'bg-slate-50'}`}
                >
                  {/* Animated sliding gradient overlay */}
                  {animatedItems.has(item.id) && (
                    <div 
                      className={`absolute inset-0 bg-gradient-to-r pointer-events-none ${
                        animatedItems.get(item.id) === 'increase'
                          ? 'from-transparent via-emerald-400/40 to-transparent'
                          : 'from-transparent via-red-400/40 to-transparent'
                      }`}
                      style={{
                        animation: animatedItems.get(item.id) === 'increase' 
                          ? 'slideRight 0.6s ease-out forwards'
                          : 'slideLeft 0.6s ease-out forwards',
                      }}
                    />
                  )}
                  <style>
                    {`
                      @keyframes slideRight {
                        0% {
                          transform: translateX(-100%);
                          opacity: 0;
                        }
                        50% {
                          opacity: 1;
                        }
                        100% {
                          transform: translateX(100%);
                          opacity: 0;
                        }
                      }
                      @keyframes slideLeft {
                        0% {
                          transform: translateX(100%);
                          opacity: 0;
                        }
                        50% {
                          opacity: 1;
                        }
                        100% {
                          transform: translateX(-100%);
                          opacity: 0;
                        }
                      }
                    `}
                  </style>
                  <div className="flex-1 relative z-10">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{item.name}</h3>
                      {(item.isLooseItem || item.is_loose) ? (
                        <span className="text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full">Loose</span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-600">
                      {item.isLooseItem || item.is_loose
                        ? `₹${item.price.toFixed(2)}/kg × ${item.cartQuantity.toFixed(2)} kg`
                        : `₹${item.price.toFixed(2)} each`
                      }
                    </p>
                  </div>

                  <div className="flex items-center gap-3 relative z-10">
                    {!item.isLooseItem && !item.is_loose ? (
                      <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-300 shadow-sm">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-2 hover:bg-red-50 hover:text-red-600 rounded-l-lg transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        {item.cartQuantity > 0 && (
                          <span className={`px-4 font-bold text-lg transition-all duration-200 ${
                            animatedItems.has(item.id) 
                              ? animatedItems.get(item.id) === 'increase'
                                ? 'text-emerald-600 scale-125' 
                                : 'text-red-600 scale-125'
                              : 'text-slate-900'
                          }`}>
                            {item.cartQuantity}
                          </span>
                        )}
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="p-2 hover:bg-emerald-50 hover:text-emerald-600 rounded-r-lg transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : null}

                    {(item.isLooseItem || item.is_loose) ? (
                      <div className="px-3 py-1 bg-amber-50 rounded-lg border border-amber-200">
                        <span className="font-bold text-amber-700">{item.cartQuantity.toFixed(2)} kg</span>
                      </div>
                    ) : null}

                    <div className="w-24 text-right">
                      <p className={`font-semibold transition-all duration-200 ${
                        animatedItems.has(item.id) 
                          ? animatedItems.get(item.id) === 'increase'
                            ? 'text-emerald-600 scale-105' 
                            : 'text-red-600 scale-105'
                          : 'text-slate-900'
                      }`}>
                        ₹{(item.price * item.cartQuantity).toFixed(2)}
                      </p>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors relative z-10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="col-span-1">
        <div className="bg-white rounded-xl border border-slate-200 p-6 sticky top-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Order Summary</h2>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-slate-600">
              <span>Items</span>
              <span>{cart.reduce((total, item) => total + item.cartQuantity, 0)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>MRP Total</span>
              <span>₹{calculateMRPTotal().toFixed(2)}</span>
            </div>
            <p className="text-xs text-slate-400 text-center">(GST Inclusive)</p>
            <div className="flex justify-between text-slate-500 text-sm">
              <span>Base Price</span>
              <span>₹{calculateBasePrice().toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-sm">
              <span>SGST (9%)</span>
              <span>₹{calculateSGST().toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-sm">
              <span>CGST (9%)</span>
              <span>₹{calculateCGST().toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between text-xl font-bold text-slate-900">
              <span>Total</span>
              <span>₹{calculateTotal().toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={() => setShowCheckout(true)}
            disabled={cart.length === 0}
            className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Printer className="w-5 h-5" />
            Checkout & Print
          </button>
        </div>
      </div>

      {showCheckout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-6 pb-4 border-b border-slate-200 flex-shrink-0">
              <h3 className="text-xl font-bold text-slate-900">Complete Sale</h3>
              <button
                onClick={() => setShowCheckout(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Customer Name (Optional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  placeholder="Enter customer name"
                  disabled={paymentMethod === 'credit'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="credit">Credit / Borrow</option>
                </select>
              </div>

              {/* Credit Customer Details */}
              {paymentMethod === 'credit' && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-800 mb-2">
                    <CreditCard className="w-5 h-5" />
                    <span className="font-semibold">Credit Sale - {creditCustomer.existingCustomer ? 'Existing Customer Found!' : 'New Customer'}</span>
                  </div>
                  
                  {creditCustomer.existingCustomer && (
                    <div className="bg-green-100 border border-green-300 rounded-lg p-3 text-sm text-green-800">
                      ✓ Existing customer found. Amount will be added to their account.
                    </div>
                  )}
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Mobile Number * (Search by mobile)
                    </label>
                    <input
                      type="tel"
                      value={creditCustomer.mobile}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                        handleMobileChange(value);
                      }}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Enter 10-digit mobile number"
                      maxLength={10}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      value={creditCustomer.name}
                      onChange={(e) => setCreditCustomer({ ...creditCustomer, name: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Enter full name"
                      required
                      disabled={creditCustomer.existingCustomer}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Address *
                    </label>
                    <textarea
                      value={creditCustomer.address}
                      onChange={(e) => setCreditCustomer({ ...creditCustomer, address: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Enter full address"
                      rows={2}
                      required
                    />
                  </div>
                  
                  <div className="bg-amber-100 rounded-lg p-3 text-sm text-amber-800">
                    ⓘ This sale will be recorded as a credit. Customer can pay later.
                  </div>
                </div>
              )}

              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>MRP Total</span>
                  <span>₹{calculateMRPTotal().toFixed(2)}</span>
                </div>
                <p className="text-xs text-slate-400 text-center">(GST Inclusive in MRP)</p>
                <div className="flex justify-between text-sm text-slate-500">
                  <span>Base Price</span>
                  <span>₹{calculateBasePrice().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>SGST (9%)</span>
                  <span>₹{calculateSGST().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>CGST (9%)</span>
                  <span>₹{calculateCGST().toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between text-xl font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span>₹{calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 p-6 pt-4 border-t border-slate-200 flex-shrink-0">
              <button
                onClick={() => setShowCheckout(false)}
                className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckout}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : 'Complete Sale'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loose Item Modal */}
      {showLooseItemModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <Scale className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {looseProductForCart ? `Add Weight - ${looseProductForCart.name}` : 'Add Loose Item'}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {looseProductForCart ? `Price per kg: ₹${looseProductForCart.price}` : 'For items sold by weight'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowLooseItemModal(false);
                  setLooseItem({ name: '', price: '', quantity: '', unit: 'kg' });
                  setLooseProductForCart(null);
                  setLooseProductSearch('');
                  setShowLooseProductSuggestions(false);
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {!looseProductForCart && (
                <div className="relative">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Search Loose Product or Enter Manually
                  </label>
                  <input
                    type="text"
                    value={looseProductSearch}
                    onChange={(e) => {
                      setLooseProductSearch(e.target.value);
                      setShowLooseProductSuggestions(true);
                    }}
                    onFocus={() => setShowLooseProductSuggestions(true)}
                    placeholder="Search for loose products..."
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                  {showLooseProductSuggestions && filteredLooseProducts.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {filteredLooseProducts.map((product) => (
                        <button
                          key={product.id}
                          onClick={() => selectLooseProduct(product)}
                          className="w-full px-4 py-3 text-left hover:bg-amber-50 border-b border-slate-200 last:border-b-0 transition-colors"
                        >
                          <div className="font-medium text-slate-900">{product.name}</div>
                          <div className="text-sm text-slate-600">
                            ₹{product.price}/kg • Stock: {product.stock_quantity} kg
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!looseProductForCart && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    value={looseItem.name}
                    onChange={(e) => setLooseItem({ ...looseItem, name: e.target.value })}
                    placeholder="e.g., Sugar, Rice, Dal..."
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                </div>
              )}

              {looseProductForCart && (
                <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                  <p className="text-sm font-medium text-amber-900 mb-1">Available Stock</p>
                  <p className="text-2xl font-bold text-amber-700">{looseProductForCart.stock_quantity.toFixed(2)} kg</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {looseProductForCart ? 'Weight (kg) *' : 'Quantity *'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={looseItem.quantity}
                    onChange={(e) => setLooseItem({ ...looseItem, quantity: e.target.value })}
                    placeholder="e.g., 1.5"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    autoFocus
                  />
                </div>
                {!looseProductForCart && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Unit
                    </label>
                    <select
                      value={looseItem.unit}
                      onChange={(e) => setLooseItem({ ...looseItem, unit: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    >
                      <option value="kg">Kilograms (kg)</option>
                      <option value="g">Grams (g)</option>
                      <option value="L">Liters (L)</option>
                      <option value="ml">Milliliters (ml)</option>
                      <option value="pcs">Pieces (pcs)</option>
                      <option value="dozen">Dozen</option>
                    </select>
                  </div>
                )}
                {looseProductForCart && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Total Price
                    </label>
                    <div className="px-4 py-2 bg-slate-100 border border-slate-300 rounded-lg text-lg font-semibold">
                      ₹{(parseFloat(looseItem.quantity || '0') * looseProductForCart.price).toFixed(2)}
                    </div>
                  </div>
                )}
              </div>

              {!looseProductForCart && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Total Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={looseItem.price}
                    onChange={(e) => setLooseItem({ ...looseItem, price: e.target.value })}
                    placeholder="Total price for this quantity"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                  {looseItem.price && looseItem.quantity && (
                    <p className="text-sm text-slate-500 mt-1">
                      Rate: ₹{(parseFloat(looseItem.price) / parseFloat(looseItem.quantity)).toFixed(2)} per {looseItem.unit}
                    </p>
                  )}
                </div>
              )}

              {!looseProductForCart && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-sm text-amber-800">
                    <strong>Tip:</strong> Use this for items like Sugar, Rice, Dal, Flour etc. that are sold by weight without packaging.
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowLooseItemModal(false);
                    setLooseItem({ name: '', price: '', quantity: '', unit: 'kg' });
                    setLooseProductForCart(null);
                    setLooseProductSearch('');
                    setShowLooseProductSuggestions(false);
                  }}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={addLooseItemToCart}
                  disabled={!looseItem.quantity || (!looseProductForCart && (!looseItem.name.trim() || !looseItem.price))}
                  className="flex-1 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
