import { useState, useEffect } from 'react';
import { db, Product } from '../lib/database';
import { IndianRupee, Package, TrendingUp, AlertCircle, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { businessProfile } = useAuth();
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalSales: 0,
    todayRevenue: 0,
    lowStockProducts: 0,
    recentSales: [] as any[],
  });
  const [loading, setLoading] = useState(true);
  const [showLowStockModal, setShowLowStockModal] = useState(false);
  const [lowStockItems, setLowStockItems] = useState<Product[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const products = await db.getProducts();
      const allSales = await db.getSales();

      // Get today's date at midnight
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Filter today's sales
      const todaySales = allSales.filter(s => {
        const saleDate = new Date(s.created_at);
        return saleDate >= today;
      });

      // Low stock: below 15 units for regular products, below 10kg for loose products
      const lowStock = products.filter(p => {
        if (p.is_loose) {
          return p.stock_quantity < 10; // Below 10kg for loose products
        }
        return p.stock_quantity < 15; // Below 15 units for regular products
      });
      
      // Calculate revenue excluding credit sales (credit payments are counted when cleared)
      // Credit sales have payment_method = 'credit', we exclude these from revenue
      const todayTotal = todaySales
        .filter(s => s.payment_method !== 'credit')
        .reduce((sum, s) => sum + Number(s.total_amount), 0);

      setLowStockItems(lowStock);
      setStats({
        totalProducts: products.length,
        totalSales: allSales.length,
        todayRevenue: todayTotal,
        lowStockProducts: lowStock.length,
        recentSales: allSales.slice(0, 5), // Get first 5 (already sorted by created_at desc)
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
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
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-slate-900 mb-1">
          Welcome back, {businessProfile?.business_name || 'POS System'}!
        </h2>
        <p className="text-sm text-slate-600">Here's an overview of your business.</p>
        {businessProfile?.created_at && (
          <p className="text-xs text-slate-500 mt-1">Profile created on: {new Date(businessProfile.created_at).toLocaleDateString()}</p>
        )}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-4">
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg p-4 text-white cursor-pointer hover:from-emerald-600 hover:to-emerald-700 transition-all hover:shadow-lg" onClick={() => onNavigate('sales')}>
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white bg-opacity-20 rounded-lg">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <p className="text-emerald-100 text-xs mb-1">Today's Revenue</p>
          <p className="text-2xl font-bold">₹{stats.todayRevenue.toFixed(2)}</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-4 text-white cursor-pointer hover:from-blue-600 hover:to-blue-700 transition-all hover:shadow-lg" onClick={() => onNavigate('inventory')}>
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white bg-opacity-20 rounded-lg">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <p className="text-blue-100 text-xs mb-1">Total Products</p>
          <p className="text-2xl font-bold">{stats.totalProducts}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-lg p-4 text-white cursor-pointer hover:from-amber-600 hover:to-amber-700 transition-all hover:shadow-lg" onClick={() => onNavigate('sales')}>
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white bg-opacity-20 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-amber-100 text-xs mb-1">Total Sales</p>
          <p className="text-2xl font-bold">{stats.totalSales}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-4 text-white cursor-pointer hover:from-red-600 hover:to-red-700 transition-all hover:shadow-lg" onClick={() => setShowLowStockModal(true)}>
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-white bg-opacity-20 rounded-lg">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-red-100 text-xs mb-1">Low Stock Items</p>
          <p className="text-2xl font-bold">{stats.lowStockProducts}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <h3 className="text-base font-bold text-slate-900 mb-3">Recent Sales</h3>
          {stats.recentSales.length === 0 ? (
            <p className="text-slate-600 text-center py-8">No sales yet</p>
          ) : (
            <div className="space-y-2">
              {stats.recentSales.map((sale) => (
                <div key={sale.id} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {sale.customer_name || 'Walk-in Customer'}
                    </p>
                    <p className="text-xs text-slate-600">
                      {new Date(sale.created_at).toLocaleString()}
                    </p>
                  </div>
                  <p className="font-semibold text-slate-900">
                    ₹{Number(sale.total_amount).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <h3 className="text-base font-bold text-slate-900 mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Getting Started</h4>
              <ul className="space-y-1.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                  Add products to your inventory
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  Generate QR codes for each product
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                  Use POS to scan and sell products
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-slate-500 rounded-full"></span>
                  Track sales and manage inventory
                </li>
              </ul>
            </div>

            <div className="p-3 bg-gradient-to-br from-slate-900 to-slate-800 rounded-lg text-white">
              <h4 className="text-sm font-semibold mb-1.5">System Status</h4>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                <span className="text-xs">All systems operational</span>
              </div>
            </div>

            <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg text-white">
              <h4 className="text-sm font-semibold mb-2">Product Information</h4>
              <div className="space-y-1.5 text-xs">
                <div>
                  <p className="text-blue-100 text-xs mb-0.5">Developed By</p>
                  <p className="font-medium text-xs">S Mohanty</p>
                </div>
                <div className="pt-1.5 border-t border-blue-400">
                  <p className="text-blue-100 text-xs mb-0.5">Sales & Support</p>
                  <p className="font-medium text-xs">mohantys@zohomail.in</p>
                  <p className="font-medium text-xs">+91 7684002529</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Modal */}
      {showLowStockModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Low Stock Alert</h3>
                  <p className="text-sm text-slate-600">{lowStockItems.length} products need restocking</p>
                </div>
              </div>
              <button
                onClick={() => setShowLowStockModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              {lowStockItems.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">All products are well stocked!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {lowStockItems
                    .sort((a, b) => a.stock_quantity - b.stock_quantity)
                    .map((product) => (
                      <div 
                        key={product.id} 
                        className={`p-4 rounded-lg border ${
                          product.stock_quantity === 0 
                            ? 'bg-red-50 border-red-200' 
                            : (product.is_loose ? product.stock_quantity < 5 : product.stock_quantity < 8)
                              ? 'bg-amber-50 border-amber-200'
                              : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-slate-900">{product.name}</h4>
                              {product.stock_quantity === 0 && (
                                <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">Out of Stock</span>
                              )}
                              {product.stock_quantity > 0 && (product.is_loose ? product.stock_quantity < 5 : product.stock_quantity < 8) && (
                                <span className="text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full">Critical</span>
                              )}
                            </div>
                            <p className="text-sm text-slate-600 mb-2">{product.description}</p>
                            <div className="flex flex-wrap gap-3 text-sm">
                              <span className="text-slate-500">
                                Category: <span className="text-slate-700">{product.category}</span>
                              </span>
                              <span className="text-slate-500">
                                SKU: <span className="text-slate-700 font-mono">{product.sku || 'N/A'}</span>
                              </span>
                              <span className="text-slate-500">
                                Price: <span className="text-slate-700 font-semibold">₹{product.price.toFixed(2)}</span>
                              </span>
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <p className={`text-2xl font-bold ${
                              product.stock_quantity === 0 
                                ? 'text-red-600' 
                                : (product.is_loose ? product.stock_quantity < 5 : product.stock_quantity < 8)
                                  ? 'text-amber-600'
                                  : 'text-slate-900'
                            }`}>
                              {product.is_loose ? product.stock_quantity.toFixed(2) : product.stock_quantity}
                            </p>
                            <p className="text-xs text-slate-500">{product.is_loose ? 'kg left' : 'units left'}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Tip:</strong> Go to Inventory to update stock quantities for these products.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
