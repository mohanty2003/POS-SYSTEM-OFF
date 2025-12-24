
import { useState, useEffect, useMemo } from 'react';
import { db, Sale, SaleItem } from '../lib/database';
import { TrendingUp, ShoppingBag, Calendar, Search, Eye, CreditCard, Wallet, Banknote, Filter, Download, Receipt, X } from 'lucide-react';
import * as XLSX from 'xlsx';

interface SaleWithItems extends Sale {
  items?: SaleItem[];
}


export default function Sales() {
  const [sales, setSales] = useState<SaleWithItems[]>([]);
  const [creditSales, setCreditSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSale, setSelectedSale] = useState<SaleWithItems | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [exportFromDate, setExportFromDate] = useState('');
  const [exportToDate, setExportToDate] = useState('');
  const [stats, setStats] = useState({
    today: 0,
    week: 0,
    month: 0,
    total: 0,
  });
  const [profileCreatedAt, setProfileCreatedAt] = useState<string>('');


  useEffect(() => {
    loadSales();
    // Fetch business profile for min date and set as default exportFromDate
    db.getBusinessProfile?.().then(profile => {
      let dateStr = new Date().toISOString().split('T')[0]; // Default to today
      
      if (profile && profile.created_at) {
        // SQLite CURRENT_TIMESTAMP format: "2025-12-22 10:30:00" or ISO "2025-12-22T10:30:00"
        dateStr = profile.created_at.includes('T') 
          ? profile.created_at.split('T')[0] 
          : profile.created_at.split(' ')[0];
      }
      
      setProfileCreatedAt(dateStr);
      setExportFromDate(dateStr); // set as default
    });
  }, []);

  const loadSales = async () => {
    try {
      const data = await db.getSales();
      setSales(data || []);
      calculateStats(data || []);
      
      // Load credit sales to get accurate pending balances
      const creditData = await db.getCreditSales();
      setCreditSales(creditData || []);
    } catch (error) {
      console.error('Error loading sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSaleItems = async (saleId: string) => {
    try {
      const data = await db.getSaleItems(saleId);
      const sale = sales.find(s => s.id === saleId);
      if (sale) {
        setSelectedSale({ ...sale, items: data || [] });
      }
    } catch (error) {
      console.error('Error loading sale items:', error);
    }
  };

  const calculateStats = (salesData: Sale[]) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Filter out credit sales from revenue calculations
    // Credit payments are counted when cleared (they have payment_method as cash/card/upi)
    const paidSales = salesData.filter(s => s.payment_method !== 'credit');

    const todaySales = paidSales.filter(s => new Date(s.created_at) >= today);
    const weekSales = paidSales.filter(s => new Date(s.created_at) >= weekAgo);
    const monthSales = paidSales.filter(s => new Date(s.created_at) >= monthAgo);

    setStats({
      today: todaySales.reduce((sum, s) => sum + Number(s.total_amount), 0),
      week: weekSales.reduce((sum, s) => sum + Number(s.total_amount), 0),
      month: monthSales.reduce((sum, s) => sum + Number(s.total_amount), 0),
      total: paidSales.reduce((sum, s) => sum + Number(s.total_amount), 0),
    });
  };

  const filteredSales = sales.filter(sale =>
    sale.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter by date - filter sales for the selected date
  const dateFilteredSales = useMemo(() => {
    if (!selectedDate) return filteredSales;
    
    const selectedDateStart = new Date(selectedDate);
    selectedDateStart.setHours(0, 0, 0, 0);
    const selectedDateEnd = new Date(selectedDate);
    selectedDateEnd.setHours(23, 59, 59, 999);

    return filteredSales.filter(sale => {
      const saleDate = new Date(sale.created_at);
      return saleDate >= selectedDateStart && saleDate <= selectedDateEnd;
    });
  }, [filteredSales, selectedDate]);

  // Get min date (earliest sale date or 30 days ago)
  const minDate = useMemo(() => {
    if (sales.length === 0) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return thirtyDaysAgo.toISOString().split('T')[0];
    }
    const earliest = sales.reduce((min, sale) => {
      const saleDate = new Date(sale.created_at);
      return saleDate < min ? saleDate : min;
    }, new Date());
    return earliest.toISOString().split('T')[0];
  }, [sales]);

  // Filter by payment method
  const paymentFilteredSales = useMemo(() => {
    if (paymentFilter === 'all') return dateFilteredSales;
    return dateFilteredSales.filter(sale => sale.payment_method === paymentFilter);
  }, [dateFilteredSales, paymentFilter]);

  // Calculate payment method summary (excluding credit sales from totals)
  const paymentSummary = useMemo(() => {
    const summary = {
      cash: { count: 0, total: 0 },
      card: { count: 0, total: 0 },
      upi: { count: 0, total: 0 },
      credit: { count: 0, total: 0 },
    };

    dateFilteredSales.forEach(sale => {
      const method = sale.payment_method as keyof typeof summary;
      if (summary[method]) {
        summary[method].count++;
        summary[method].total += Number(sale.total_amount);
      }
    });

    // Calculate actual pending credit from credit_sales table
    const pendingCredits = creditSales.filter(cs => cs.status === 'pending');
    summary.credit.count = pendingCredits.length;
    summary.credit.total = pendingCredits.reduce((sum, cs) => sum + Number(cs.amount_pending || 0), 0);

    return summary;
  }, [dateFilteredSales, creditSales]);

  // Grand total for filtered sales (excluding credit sales)
  const filteredTotal = useMemo(() => {
    return paymentFilteredSales
      .filter(sale => sale.payment_method !== 'credit')
      .reduce((sum, sale) => sum + Number(sale.total_amount), 0);
  }, [paymentFilteredSales]);

  // Export to Excel function
  const exportToExcel = () => {
    if (!exportFromDate || !exportToDate) {
      setNotification({ type: 'warning', message: 'Please select both From and To dates' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    const fromDate = new Date(exportFromDate);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(exportToDate);
    toDate.setHours(23, 59, 59, 999);

    if (fromDate > toDate) {
      setNotification({ type: 'error', message: 'From date cannot be after To date' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    // Filter sales by date range
    const exportData = sales.filter(sale => {
      const saleDate = new Date(sale.created_at);
      return saleDate >= fromDate && saleDate <= toDate;
    });

    if (exportData.length === 0) {
      setNotification({ type: 'info', message: 'No sales found in the selected date range' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    // Prepare data for Excel
    const excelData = exportData.map(sale => ({
      'Receipt ID': sale.id.substring(0, 8),
      'Date': new Date(sale.created_at).toLocaleDateString(),
      'Time': new Date(sale.created_at).toLocaleTimeString(),
      'Customer Name': sale.customer_name || 'Walk-in',
      'Payment Method': sale.payment_method.toUpperCase(),
      'Amount (₹)': Number(sale.total_amount).toFixed(2)
    }));

    // Calculate totals by payment method
    const cashTotal = exportData.filter(s => s.payment_method === 'cash').reduce((sum, s) => sum + Number(s.total_amount), 0);
    const cardTotal = exportData.filter(s => s.payment_method === 'card').reduce((sum, s) => sum + Number(s.total_amount), 0);
    const upiTotal = exportData.filter(s => s.payment_method === 'upi').reduce((sum, s) => sum + Number(s.total_amount), 0);
    const grandTotal = exportData.reduce((sum, s) => sum + Number(s.total_amount), 0);

    // Add summary rows
    excelData.push({ 'Receipt ID': '', 'Date': '', 'Time': '', 'Customer Name': '', 'Payment Method': '', 'Amount (₹)': '' });
    excelData.push({ 'Receipt ID': 'SUMMARY', 'Date': '', 'Time': '', 'Customer Name': '', 'Payment Method': '', 'Amount (₹)': '' });
    excelData.push({ 'Receipt ID': 'Cash Sales', 'Date': '', 'Time': '', 'Customer Name': '', 'Payment Method': '', 'Amount (₹)': cashTotal.toFixed(2) });
    excelData.push({ 'Receipt ID': 'Card Sales', 'Date': '', 'Time': '', 'Customer Name': '', 'Payment Method': '', 'Amount (₹)': cardTotal.toFixed(2) });
    excelData.push({ 'Receipt ID': 'UPI Sales', 'Date': '', 'Time': '', 'Customer Name': '', 'Payment Method': '', 'Amount (₹)': upiTotal.toFixed(2) });
    excelData.push({ 'Receipt ID': 'GRAND TOTAL', 'Date': '', 'Time': '', 'Customer Name': '', 'Payment Method': '', 'Amount (₹)': grandTotal.toFixed(2) });

    // Create workbook and worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales Report');

    // Generate filename with date range
    const filename = `Sales_Report_${exportFromDate}_to_${exportToDate}.xlsx`;

    // Download file
    XLSX.writeFile(workbook, filename);
  };

  // Pagination calculations
  const totalPages = Math.ceil(paymentFilteredSales.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSales = paymentFilteredSales.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, paymentFilter, selectedDate]);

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
          notification.type === 'warning' ? 'bg-amber-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-2">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Sales & Reports</h2>
        <p className="text-slate-600">Track your sales performance and history</p>
      </div>

      <div className="grid grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Banknote className="w-6 h-6 text-emerald-600" />
            </div>
            <span className="text-sm text-slate-500">Today</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">₹{stats.today.toFixed(2)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-sm text-slate-500">This Week</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">₹{stats.week.toFixed(2)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-amber-600" />
            </div>
            <span className="text-sm text-slate-500">This Month</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">₹{stats.month.toFixed(2)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-slate-100 rounded-lg">
              <ShoppingBag className="w-6 h-6 text-slate-600" />
            </div>
            <span className="text-sm text-slate-500">All Time</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">₹{stats.total.toFixed(2)}</p>
        </div>
      </div>

      {/* Export to Excel Section */}
      <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 mb-6 shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-white font-bold text-lg mb-1 flex items-center gap-2">
              <Download className="w-5 h-5" />
              Export Sales Report
            </h3>
            <p className="text-emerald-50 text-sm">Download sales data as Excel file</p>
          </div>
          <div className="flex flex-row items-center gap-3 w-auto">
            <div className="flex flex-row gap-2">
              <div className="flex flex-col">
                <label className="text-emerald-50 text-xs mb-1">From Date</label>
                <input
                  type="date"
                  value={exportFromDate}
                  onChange={(e) => setExportFromDate(e.target.value)}
                  min={profileCreatedAt || undefined}
                  max={new Date().toISOString().split('T')[0]}
                  className="px-3 py-2 rounded-lg border-2 border-emerald-300 focus:border-white focus:ring-2 focus:ring-white text-sm"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-emerald-50 text-xs mb-1">To Date</label>
                <input
                  type="date"
                  value={exportToDate}
                  onChange={(e) => setExportToDate(e.target.value)}
                  min={exportFromDate || profileCreatedAt || undefined}
                  max={new Date().toISOString().split('T')[0]}
                  className="px-3 py-2 rounded-lg border-2 border-emerald-300 focus:border-white focus:ring-2 focus:ring-white text-sm"
                />
              </div>
            </div>
            <button
              onClick={exportToExcel}
              className="px-6 py-2 bg-white text-emerald-600 font-semibold rounded-lg hover:bg-emerald-50 transition-colors shadow-md flex items-center justify-center gap-2 mt-auto"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Payment Mode Summary - For End of Day Tally */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Payment Mode Summary
          </h3>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-slate-500" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={minDate}
              max={new Date().toISOString().split('T')[0]}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
            <button
              onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium transition-colors"
            >
              Today
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 mb-4">
          <button
            onClick={() => setPaymentFilter(paymentFilter === 'cash' ? 'all' : 'cash')}
            className={`p-4 rounded-xl border-2 transition-all ${
              paymentFilter === 'cash' 
                ? 'border-green-500 bg-green-50' 
                : 'border-slate-200 hover:border-green-300'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <Banknote className="w-6 h-6 text-green-600" />
              </div>
              <span className="font-semibold text-slate-900">Cash</span>
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-green-600">₹{paymentSummary.cash.total.toFixed(2)}</p>
              <p className="text-sm text-slate-500">{paymentSummary.cash.count} transactions</p>
            </div>
          </button>

          <button
            onClick={() => setPaymentFilter(paymentFilter === 'card' ? 'all' : 'card')}
            className={`p-4 rounded-xl border-2 transition-all ${
              paymentFilter === 'card' 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-slate-200 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <CreditCard className="w-6 h-6 text-blue-600" />
              </div>
              <span className="font-semibold text-slate-900">Card</span>
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-blue-600">₹{paymentSummary.card.total.toFixed(2)}</p>
              <p className="text-sm text-slate-500">{paymentSummary.card.count} transactions</p>
            </div>
          </button>

          <button
            onClick={() => setPaymentFilter(paymentFilter === 'upi' ? 'all' : 'upi')}
            className={`p-4 rounded-xl border-2 transition-all ${
              paymentFilter === 'upi' 
                ? 'border-purple-500 bg-purple-50' 
                : 'border-slate-200 hover:border-purple-300'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Wallet className="w-6 h-6 text-purple-600" />
              </div>
              <span className="font-semibold text-slate-900">UPI</span>
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-purple-600">₹{paymentSummary.upi.total.toFixed(2)}</p>
              <p className="text-sm text-slate-500">{paymentSummary.upi.count} transactions</p>
            </div>
          </button>

          <button
            onClick={() => setPaymentFilter(paymentFilter === 'credit' ? 'all' : 'credit')}
            className={`p-4 rounded-xl border-2 transition-all ${
              paymentFilter === 'credit' 
                ? 'border-orange-500 bg-orange-50' 
                : 'border-slate-200 hover:border-orange-300'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Receipt className="w-6 h-6 text-orange-600" />
              </div>
              <span className="font-semibold text-slate-900">Credit</span>
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-orange-600">₹{paymentSummary.credit.total.toFixed(2)}</p>
              <p className="text-sm text-slate-500">{paymentSummary.credit.count} pending</p>
            </div>
          </button>
        </div>

        {/* Total Summary Box */}
        <div className="bg-slate-900 rounded-xl p-4 text-white">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-slate-300 text-sm">
                {paymentFilter === 'all' ? 'Total Collection' : `${paymentFilter.charAt(0).toUpperCase() + paymentFilter.slice(1)} Collection`}
                {' '}({new Date(selectedDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })})
              </p>
              <p className="text-3xl font-bold">₹{filteredTotal.toFixed(2)}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-300 text-sm">Transactions</p>
              <p className="text-2xl font-bold">{paymentFilteredSales.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by customer name or receipt ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
        </div>

        {paymentFilteredSales.length === 0 ? (
          <div className="text-center py-12">
            <ShoppingBag className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No sales found</h3>
            <p className="text-slate-600">
              {searchTerm || paymentFilter !== 'all' ? 'Try adjusting your filters' : 'Start making sales to see them here'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Receipt ID</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Date & Time</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Payment</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Amount</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSales.map((sale) => (
                  <tr key={sale.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 text-sm text-slate-600 font-mono">
                      #{sale.id.substring(0, 8)}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {new Date(sale.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {sale.customer_name || 'Walk-in'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                        sale.payment_method === 'cash' 
                          ? 'bg-green-100 text-green-700'
                          : sale.payment_method === 'card'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-purple-100 text-purple-700'
                      }`}>
                        {sale.payment_method === 'cash' && <Banknote className="w-3 h-3" />}
                        {sale.payment_method === 'card' && <CreditCard className="w-3 h-3" />}
                        {sale.payment_method === 'upi' && <Wallet className="w-3 h-3" />}
                        {sale.payment_method === 'upi' ? 'UPI' : sale.payment_method.charAt(0).toUpperCase() + sale.payment_method.slice(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-semibold text-slate-900 text-right">
                      ₹{Number(sale.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => loadSaleItems(sale.id)}
                        className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all inline-flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-6 flex flex-row items-center justify-between gap-4">
                <div className="text-sm text-slate-600">
                  Showing {startIndex + 1}-{Math.min(endIndex, paymentFilteredSales.length)} of {paymentFilteredSales.length} sales
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          currentPage === page
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">Sale Details</h3>
              <button
                onClick={() => setSelectedSale(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <span className="text-2xl">&times;</span>
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6 bg-slate-50 rounded-lg p-4">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Receipt ID</p>
                  <p className="font-mono font-semibold">#{selectedSale.id.substring(0, 8)}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Date & Time</p>
                  <p className="font-semibold">{new Date(selectedSale.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Customer</p>
                  <p className="font-semibold">{selectedSale.customer_name || 'Walk-in'}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Payment Method</p>
                  <p className="font-semibold capitalize">{selectedSale.payment_method}</p>
                </div>
                {selectedSale.notes && (
                  <div className="col-span-2">
                    <p className="text-sm text-slate-600 mb-1">Notes</p>
                    <p className="font-semibold text-blue-600">{selectedSale.notes}</p>
                  </div>
                )}
              </div>

              <h4 className="font-semibold text-slate-900 mb-3">Items</h4>
              <div className="space-y-3 mb-6">
                {selectedSale.items?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-900">{item.product_name}</p>
                      <p className="text-sm text-slate-600">
                        ₹{Number(item.unit_price).toFixed(2)} × {item.quantity}
                      </p>
                    </div>
                    <p className="font-semibold text-slate-900">
                      ₹{Number(item.subtotal).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center text-xl font-bold text-slate-900">
                  <span>Total</span>
                  <span>₹{Number(selectedSale.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
