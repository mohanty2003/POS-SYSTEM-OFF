import { useState, useEffect, useMemo } from 'react';
import { db, Product } from '../lib/database';
import { Plus, Edit2, Trash2, Search, Package, X, Scan, Barcode, Download, Printer } from 'lucide-react';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [barcodeSearch, setBarcodeSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [barcodePopup, setBarcodePopup] = useState<{ show: boolean; product: Product | null }>({ show: false, product: null });
  const [showBarcodeLookup, setShowBarcodeLookup] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [restockModal, setRestockModal] = useState<{ show: boolean; product: Product | null }>({ show: false, product: null });
  const [restockQuantity, setRestockQuantity] = useState('');
  const [restockPrice, setRestockPrice] = useState('');
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    weight: '',
    unit: 'kg',
    stock_quantity: '',
    sku: '',
    barcode: '',
    category: 'General',
    is_loose: false,
    image_url: '',
  });

  useEffect(() => {
    loadProducts();
  }, []);

  // Barcode scanner integration - auto-search for products
  useBarcodeScanner({
    onScan: async (scannedBarcode) => {
      // If add/edit product modal is open, fill the barcode field
      if (showModal) {
        setFormData(prev => ({ ...prev, barcode: scannedBarcode }));
      }
      // If barcode lookup modal is open, fill the search field
      else if (showBarcodeLookup) {
        setBarcodeSearch(scannedBarcode);
      }
      // Otherwise, search for the product in inventory
      else {
        setSearchTerm(scannedBarcode);
        const product = await db.getProductByBarcode(scannedBarcode);
        if (product) {
          setNotification({ type: 'success', message: `Found: ${product.name}` });
          setTimeout(() => setNotification(null), 3000);
        } else {
          setNotification({ type: 'info', message: 'Product not found in inventory' });
          setTimeout(() => setNotification(null), 3000);
        }
      }
    },
    enabled: !barcodePopup.show && !restockModal.show,
  });

  const loadProducts = async () => {
    try {
      const data = await db.getProducts();
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // When editing, preserve the original is_loose value; when adding new, use form value
      const isLoose = editingProduct ? (editingProduct.is_loose || false) : formData.is_loose;
      
      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price) || 0,
        weight: parseFloat(formData.weight) || 0,
        unit: isLoose ? 'kg' : formData.unit, // Always kg for loose products
        stock_quantity: isLoose 
          ? parseFloat(formData.stock_quantity) || 0  // Allow decimal for loose products (kg)
          : parseInt(formData.stock_quantity) || 0,
        sku: formData.sku,
        barcode: formData.barcode || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        category: formData.category,
        image_url: formData.image_url || '',
        is_loose: isLoose,
      };

      if (editingProduct) {
        await db.updateProduct(editingProduct.id, productData);
      } else {
        await db.createProduct(productData);
      }

      await loadProducts();
      resetForm();
      setShowModal(false);
    } catch (error) {
      console.error('Error saving product:', error);
      setNotification({ type: 'error', message: 'Failed to save product. Please try again.' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      await db.deleteProduct(id);
      await loadProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      setNotification({ type: 'error', message: 'Failed to delete product.' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleRestockConfirm = async () => {
    if (!restockModal.product) return;

    const rawQty = restockQuantity.trim();
    const qty = parseFloat(rawQty);
    if (!rawQty || Number.isNaN(qty) || qty <= 0) {
      setNotification({ type: 'error', message: 'Please enter a valid quantity to restock' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    try {
      const quantityChange = restockModal.product.is_loose ? qty : Math.floor(qty);

      // Compute new stock and price, then issue a single full update
      const newStock = (restockModal.product.stock_quantity || 0) + quantityChange;
      const newPrice = restockPrice.trim()
        ? (() => {
            const priceVal = parseFloat(restockPrice);
            if (Number.isNaN(priceVal) || priceVal < 0) {
              throw new Error('invalid-price');
            }
            return priceVal;
          })()
        : restockModal.product.price;

      await db.updateProduct(restockModal.product.id, {
        name: restockModal.product.name,
        description: restockModal.product.description,
        price: newPrice,
        weight: restockModal.product.weight,
        unit: restockModal.product.unit,
        stock_quantity: newStock,
        sku: restockModal.product.sku,
        barcode: restockModal.product.barcode,
        category: restockModal.product.category,
        image_url: restockModal.product.image_url,
        is_loose: Boolean(restockModal.product.is_loose),
      });

      await loadProducts();
      setRestockModal({ show: false, product: null });
      setRestockQuantity('');
      setRestockPrice('');
      setNotification({ type: 'success', message: 'Stock updated successfully' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error: any) {
      if (error?.message === 'invalid-price') {
        setNotification({ type: 'error', message: 'Please enter a valid price' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }
      console.error('Error updating stock:', error);
      setNotification({ type: 'error', message: 'Failed to update stock. Please try again.' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price ? product.price.toString() : '',
      weight: product.weight ? product.weight.toString() : '',
      unit: product.unit,
      stock_quantity: product.stock_quantity ? product.stock_quantity.toString() : '',
      sku: product.sku,
      barcode: product.barcode,
      category: product.category,
      is_loose: product.is_loose || false,
      image_url: product.image_url || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      weight: '',
      unit: 'kg',
      stock_quantity: '',
      sku: '',
      barcode: '',
      category: 'General',
      is_loose: false,
      image_url: '',
    });
    setEditingProduct(null);
    setBarcodeSearch('');
    setShowNewCategoryInput(false);
    setNewCategoryName('');
  };

  // Get unique categories from products
  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category));
    return ['all', ...Array.from(cats).sort()];
  }, [products]);

  // Get categories for dropdown (without 'all')
  const existingCategories = useMemo(() => {
    const cats = new Set(products.map(p => p.category).filter(c => c && c.trim()));
    const defaultCats = ['General', 'Food', 'Beverages', 'Snacks', 'Dairy', 'Grocery', 'Personal Care', 'Household', 'Electronics', 'Clothing'];
    defaultCats.forEach(c => cats.add(c));
    return Array.from(cats).sort();
  }, [products]);

  // Lookup product from Universal Product Database (Open Food Facts)
  const lookupProductFromDatabase = async () => {
    if (!barcodeSearch.trim()) return;
    
    setLookupLoading(true);
    
    try {
      // First check if product already exists in local database
      const existingProduct = await db.getProductByBarcode(barcodeSearch.trim());
      if (existingProduct) {
        // Instead of blocking, offer restock or edit flow
        setRestockModal({ show: true, product: existingProduct });
        setRestockQuantity('');
        setRestockPrice(existingProduct.price ? existingProduct.price.toString() : '');
        setShowBarcodeLookup(false);
        setBarcodeSearch('');
        setLookupLoading(false);
        return;
      }

      // Fetch from Open Food Facts API (free universal product database)
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcodeSearch.trim()}.json`);
      const data = await response.json();
      
      if (data.status === 1 && data.product) {
        const product = data.product;
        
        // Get product image URL from Open Food Facts
        const imageUrl = product.image_front_url || product.image_url || product.image_small_url || '';
        
        // Auto-fill form with fetched data - directly open form
        setFormData({
          name: product.product_name || product.product_name_en || '',
          description: product.generic_name || product.ingredients_text || '',
          price: '',
          weight: product.quantity ? String(parseFloat(product.quantity) || '') : '',
          unit: 'g',
          stock_quantity: '',
          sku: '',
          barcode: barcodeSearch.trim(),
          category: product.categories_tags?.[0]?.replace('en:', '') || 'General',
          is_loose: false,
          image_url: imageUrl,
        });
      } else {
        // Product not found in database - open empty form with barcode pre-filled
        setFormData({
          name: '',
          description: '',
          price: '',
          weight: '',
          unit: 'kg',
          stock_quantity: '',
          sku: '',
          barcode: barcodeSearch.trim(),
          category: 'General',
          is_loose: false,
          image_url: '',
        });
      }
      
      // Close lookup popup and open product form
      setShowBarcodeLookup(false);
      setBarcodeSearch('');
      setShowModal(true);
      
    } catch (error) {
      console.error('Error looking up product:', error);
      // If API fails (offline), open form with barcode pre-filled
      setFormData({
        name: '',
        description: '',
        price: '',
        weight: '',
        unit: 'kg',
        stock_quantity: '',
        sku: '',
        barcode: barcodeSearch.trim(),
        category: 'General',
        is_loose: false,
        image_url: '',
      });
      setShowBarcodeLookup(false);
      setBarcodeSearch('');
      setShowModal(true);
    } finally {
      setLookupLoading(false);
    }
  };

  // Filter products by search term and category
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const getBarcodeUrl = (barcode: string) => {
    // Use bwip-js online API for barcode generation
    return `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(barcode)}&scale=3&height=15&includetext`;
  };

  // Generate an offline-friendly placeholder SVG as data URL
  const getPlaceholderImage = (text: string) => {
    const initials = text.substring(0, 2).toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="#f1f5f9"/>
      <text x="64" y="72" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="#64748b" text-anchor="middle">${initials}</text>
    </svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  };

  // Get product image URL - only use if manually set, otherwise show placeholder
  const getProductImageUrl = (productName: string, imageUrl?: string) => {
    if (imageUrl && imageUrl.trim()) return imageUrl;
    // Return offline-friendly SVG placeholder
    return getPlaceholderImage(productName);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Toast Notifications */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-2">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="flex flex-row justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Inventory</h2>
          <p className="text-slate-600">Manage your products and stock</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setBarcodeSearch('');
              setShowBarcodeLookup(true);
            }}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-700 transition-colors"
          >
            <Scan className="w-5 h-5" />
            Scan Barcode
          </button>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="bg-slate-900 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Product
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by name, barcode, or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
          />
        </div>
      </div>

      {/* Excel-style Category Tabs */}
      <div className="flex flex-wrap border-b-2 border-slate-300 mb-6">
        {categories.map((cat, index) => {
          const tabColors = [
            'bg-emerald-500 hover:bg-emerald-600 border-emerald-600', // All
            'bg-blue-500 hover:bg-blue-600 border-blue-600',
            'bg-purple-500 hover:bg-purple-600 border-purple-600',
            'bg-orange-500 hover:bg-orange-600 border-orange-600',
            'bg-pink-500 hover:bg-pink-600 border-pink-600',
            'bg-teal-500 hover:bg-teal-600 border-teal-600',
            'bg-red-500 hover:bg-red-600 border-red-600',
            'bg-indigo-500 hover:bg-indigo-600 border-indigo-600',
            'bg-yellow-500 hover:bg-yellow-600 border-yellow-600',
            'bg-cyan-500 hover:bg-cyan-600 border-cyan-600',
          ];
          const colorClass = tabColors[index % tabColors.length];
          const isSelected = selectedCategory === cat;
          
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-sm font-semibold transition-all border-t-2 border-l-2 border-r-2 rounded-t-lg mr-1 ${
                isSelected
                  ? `${colorClass} text-white -mb-[2px] pb-[10px]`
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-300'
              }`}
            >
              {cat === 'all' ? '📋 All' : cat}
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                isSelected ? 'bg-white/30' : 'bg-slate-300'
              }`}>
                {cat === 'all' 
                  ? products.length 
                  : products.filter(p => p.category === cat).length}
              </span>
            </button>
          );
        })}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No products found</h3>
          <p className="text-slate-600">
            {searchTerm ? 'Try adjusting your search' : 'Add your first product to get started'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-900">{product.name}</h3>
                    {Boolean(product.is_loose) && (
                      <span className="text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full">Loose</span>
                    )}
                  </div>
                  {product.description && (
                    <p className="text-sm text-slate-600 mb-2" title={product.description}>
                      {product.description.split(/[\s,]+/).slice(0, 3).join(' ')}
                    </p>
                  )}
                  <p className="text-sm text-slate-500">SKU: {product.sku || 'N/A'}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setBarcodePopup({ show: true, product })}
                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                    title="View Barcode"
                  >
                    <Barcode className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleEdit(product)}
                    className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                    title="Edit Product"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all"
                    title="Delete Product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Product Image */}
              <div className="flex items-center justify-center mb-4 bg-slate-50 rounded-lg p-4">
                <img
                  src={getProductImageUrl(product.name, product.image_url)}
                  alt={product.name}
                  className="w-32 h-32 object-contain"
                  onError={(e) => {
                    // Use offline-friendly SVG placeholder on error
                    (e.target as HTMLImageElement).src = getPlaceholderImage(product.name);
                  }}
                />
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Price:</span>
                  <span className="font-semibold text-slate-900">
                    ₹{product.price.toFixed(2)}{Boolean(product.is_loose) && '/kg'}
                  </span>
                </div>
                {!Boolean(product.is_loose) && product.weight > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Weight:</span>
                    <span className="text-slate-900">{product.weight} {product.unit}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">Stock:</span>
                  <span className={`font-medium ${product.stock_quantity <= 10 ? 'text-red-600' : 'text-green-600'}`}>
                    {Boolean(product.is_loose) 
                      ? `${product.stock_quantity.toFixed(2)} kg`
                      : `${product.stock_quantity} units`
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Category:</span>
                  <span className="text-slate-900">{product.category}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Loose Product Checkbox - Only show when adding new product */}
                {!editingProduct && (
                  <div className="md:col-span-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="is_loose"
                        checked={formData.is_loose}
                        onChange={(e) => setFormData({ ...formData, is_loose: e.target.checked, unit: 'kg' })}
                        className="w-5 h-5 text-amber-600 border-slate-300 rounded focus:ring-amber-500"
                      />
                      <label htmlFor="is_loose" className="text-sm font-medium text-slate-700">
                        Loose Product <span className="text-slate-500">(sold by weight in kg - like rice, dal, vegetables)</span>
                      </label>
                    </div>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Stock Quantity * {(Boolean(formData.is_loose) || Boolean(editingProduct?.is_loose)) && <span className="text-amber-600">(in kg)</span>}
                  </label>
                  <input
                    type="number"
                    step={(Boolean(formData.is_loose) || Boolean(editingProduct?.is_loose)) ? "0.01" : "1"}
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    required
                  />
                </div>

                {!Boolean(formData.is_loose || editingProduct?.is_loose) && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Weight
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Unit
                  </label>
                  {(formData.is_loose || editingProduct?.is_loose) ? (
                    <div className="w-full px-4 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600">
                      Kilograms (kg) - Fixed for loose products
                    </div>
                  ) : (
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    >
                      <option value="kg">Kilograms (kg)</option>
                      <option value="g">Grams (g)</option>
                      <option value="lb">Pounds (lb)</option>
                      <option value="oz">Ounces (oz)</option>
                      <option value="ml">Milliliters (ml)</option>
                      <option value="l">Liters (l)</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Category
                  </label>
                  {showNewCategoryInput ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="Enter new category name..."
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newCategoryName.trim()) {
                            setFormData({ ...formData, category: newCategoryName.trim() });
                            setShowNewCategoryInput(false);
                            setNewCategoryName('');
                          }
                        }}
                        className="px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewCategoryInput(false);
                          setNewCategoryName('');
                        }}
                        className="px-3 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <select
                        value={formData.category}
                        onChange={(e) => {
                          if (e.target.value === '__new__') {
                            setShowNewCategoryInput(true);
                          } else {
                            setFormData({ ...formData, category: e.target.value });
                          }
                        }}
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                      >
                        {existingCategories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                        <option value="__new__" className="text-emerald-600 font-medium">➕ Add New Category...</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Barcode (leave empty to auto-generate)
                  </label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    data-barcode-input="true"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    placeholder="Scan or enter barcode"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Product Image URL <span className="text-slate-400 text-xs">(optional - paste external image link)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="https://example.com/product-image.jpg"
                      className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    />
                    {formData.image_url && (
                      <div className="w-12 h-12 border border-slate-200 rounded-lg overflow-hidden flex-shrink-0">
                        <img
                          src={formData.image_url}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Use inline SVG for error state
                            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><rect width="48" height="48" fill="#f1f5f9"/><text x="24" y="30" font-family="Arial" font-size="16" fill="#64748b" text-anchor="middle">?</text></svg>`;
                            (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barcode Popup Modal */}
      {barcodePopup.show && barcodePopup.product && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Product Barcode</h3>
              <button
                onClick={() => setBarcodePopup({ show: false, product: null })}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center mb-4">
              <p className="font-medium text-slate-800">{barcodePopup.product.name}</p>
              <p className="text-sm text-slate-500">{barcodePopup.product.barcode}</p>
            </div>

            {/* Barcode Display */}
            <div id="barcode-print-area" className="bg-white p-4 rounded-lg border border-slate-200 mb-4">
              <div className="flex flex-col items-center">
                <img
                  id="barcode-image"
                  src={getBarcodeUrl(barcodePopup.product.barcode)}
                  alt={`Barcode for ${barcodePopup.product.name}`}
                  className="h-16 max-w-full"
                />
                <span className="text-sm font-mono mt-2">{barcodePopup.product.barcode}</span>
                <span className="text-xs text-slate-500 mt-1">₹{barcodePopup.product.price.toFixed(2)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={async () => {
                  // Download barcode as image - fetch and save to PC
                  const product = barcodePopup.product;
                  if (!product) return;
                  
                  try {
                    const response = await fetch(getBarcodeUrl(product.barcode));
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `barcode-${product.barcode}.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    window.URL.revokeObjectURL(url);
                  } catch (error) {
                    console.error('Download failed:', error);
                    setNotification({ type: 'error', message: 'Failed to download barcode. Please try again.' });
                    setTimeout(() => setNotification(null), 3000);
                  }
                }}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <button
                onClick={() => {
                  // Print barcode in bill width format (58mm thermal printer)
                  const product = barcodePopup.product;
                  if (!product) return;
                  
                  const printWindow = window.open('', '_blank', 'width=300,height=200');
                  if (printWindow) {
                    printWindow.document.write(`
                      <!DOCTYPE html>
                      <html>
                      <head>
                        <title>Barcode - ${product.name}</title>
                        <style>
                          @page { size: 58mm auto; margin: 2mm; }
                          body { 
                            font-family: Arial, sans-serif; 
                            margin: 0; 
                            padding: 4px;
                            width: 54mm;
                          }
                          .barcode-container {
                            text-align: center;
                            padding: 4px 0;
                            border-bottom: 1px dashed #ccc;
                          }
                          .product-name {
                            font-size: 10px;
                            font-weight: bold;
                            margin-bottom: 4px;
                            word-wrap: break-word;
                          }
                          .barcode-img {
                            max-width: 100%;
                            height: 30px;
                          }
                          .barcode-number {
                            font-size: 9px;
                            font-family: monospace;
                            margin-top: 2px;
                          }
                          .price {
                            font-size: 11px;
                            font-weight: bold;
                            margin-top: 2px;
                          }
                        </style>
                      </head>
                      <body>
                        <div class="barcode-container">
                          <div class="product-name">${product.name}</div>
                          <img class="barcode-img" src="${getBarcodeUrl(product.barcode)}" alt="Barcode" />
                          <div class="barcode-number">${product.barcode}</div>
                          <div class="price">₹${product.price.toFixed(2)}</div>
                        </div>
                      </body>
                      </html>
                    `);
                    printWindow.document.close();
                    printWindow.onload = () => {
                      printWindow.print();
                      printWindow.close();
                    };
                  }
                }}
                className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print (Bill Width)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restock Existing Product Modal */}
      {restockModal.show && restockModal.product && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setRestockModal({ show: false, product: null });
              setRestockQuantity('');
              setRestockPrice('');
            }
          }}
        >
          <div 
            className="bg-white rounded-xl max-w-lg w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Product already exists</h3>
                <p className="text-sm text-slate-600">Restock or edit the existing item.</p>
              </div>
              <button
                onClick={() => {
                  setRestockModal({ show: false, product: null });
                  setRestockQuantity('');
                  setRestockPrice('');
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <p className="text-sm text-slate-800 font-semibold">{restockModal.product.name}</p>
              <p className="text-xs text-slate-500">Barcode: {restockModal.product.barcode}</p>
              <p className="text-xs text-slate-500">Current stock: {restockModal.product.is_loose ? `${restockModal.product.stock_quantity.toFixed(2)} kg` : `${restockModal.product.stock_quantity} units`}</p>
              <p className="text-xs text-slate-500">Current price: ₹{restockModal.product.price.toFixed(2)}{restockModal.product.is_loose ? '/kg' : ''}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Add quantity ({restockModal.product.is_loose ? 'kg' : 'units'})
                </label>
                <input
                  type="number"
                  step={restockModal.product.is_loose ? "0.01" : "1"}
                  value={restockQuantity}
                  onChange={(e) => setRestockQuantity(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder={restockModal.product.is_loose ? 'e.g., 2.5' : 'e.g., 20'}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Update price (optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={restockPrice}
                  onChange={(e) => setRestockPrice(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder={`Current: ₹${restockModal.product.price.toFixed(2)}`}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setRestockModal({ show: false, product: null });
                  setRestockQuantity('');
                  setRestockPrice('');
                }}
                className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (restockModal.product) {
                    handleEdit(restockModal.product);
                  }
                  setRestockModal({ show: false, product: null });
                  setRestockQuantity('');
                  setRestockPrice('');
                }}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Edit product
              </button>
              <button
                onClick={handleRestockConfirm}
                className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
              >
                Restock now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barcode Lookup Popup */}
      {showBarcodeLookup && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowBarcodeLookup(false);
              setBarcodeSearch('');
            }
          }}
        >
          <div 
            className="bg-white rounded-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">🌐 Scan Barcode</h3>
              <button
                onClick={() => {
                  setShowBarcodeLookup(false);
                  setBarcodeSearch('');
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 mb-4">
              Scan a barcode or enter the number to fetch product details from the universal database.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Barcode Number
                </label>
                <input
                  type="text"
                  value={barcodeSearch}
                  onChange={(e) => setBarcodeSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && barcodeSearch.trim() && !lookupLoading) {
                      lookupProductFromDatabase();
                    }
                  }}
                  data-barcode-input="true"
                  placeholder="Scan or type barcode number..."
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-lg"
                  autoFocus
                  disabled={lookupLoading}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowBarcodeLookup(false);
                    setBarcodeSearch('');
                  }}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
                  disabled={lookupLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={lookupProductFromDatabase}
                  disabled={!barcodeSearch.trim() || lookupLoading}
                  className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {lookupLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Looking up...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Lookup & Add
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
