import { useState, useEffect } from 'react';
import { db } from '../lib/database';
import { CreditCard, Phone, MapPin, IndianRupee, Calendar, X, Plus, Trash2, ShoppingBag, Search, User } from 'lucide-react';

export default function CreditManagement() {
  const [creditSales, setCreditSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCredit, setSelectedCredit] = useState<any>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'paid'>('all');
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [transactionItems, setTransactionItems] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    loadCreditSales();
  }, []);

  const loadCreditSales = async () => {
    try {
      const sales = await db.getCreditSales();
      setCreditSales(sales);
    } catch (error) {
      console.error('Error loading credit sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (creditSale: any) => {
    try {
      const details = await db.getCreditSaleDetails(creditSale.id);
      setSelectedCredit(details);
    } catch (error) {
      console.error('Error loading credit details:', error);
    }
  };

  const handleViewTransactionItems = async (transaction: any) => {
    if (transaction.type !== 'purchase' || !transaction.sale_id) return;
    
    try {
      const items = await db.getTransactionItems(transaction.sale_id);
      setTransactionItems(items);
      setSelectedTransaction(transaction);
    } catch (error) {
      console.error('Error loading transaction items:', error);
    }
  };

  const handleAddPayment = async () => {
    if (!selectedCredit || !paymentAmount || parseFloat(paymentAmount) <= 0) {
      setNotification({ type: 'warning', message: 'Please enter a valid payment amount' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    const amount = parseFloat(paymentAmount);
    if (amount > selectedCredit.amount_pending) {
      setNotification({ type: 'error', message: 'Payment amount cannot exceed pending amount' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    try {
      await db.addCreditPayment({
        credit_sale_id: selectedCredit.id,
        amount,
        payment_method: paymentMethod,
        notes: paymentNotes,
      });

      // Reload data
      await loadCreditSales();
      const updatedDetails = await db.getCreditSaleDetails(selectedCredit.id);
      setSelectedCredit(updatedDetails);

      // Reset form
      setPaymentAmount('');
      setPaymentNotes('');
      setShowPaymentModal(false);

      if (updatedDetails.status === 'paid') {
        setNotification({ type: 'success', message: 'Credit fully paid!' });
        setTimeout(() => setNotification(null), 3000);
      }
    } catch (error) {
      console.error('Error adding payment:', error);
      setNotification({ type: 'error', message: 'Failed to add payment' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleDeleteCredit = async (creditId: string) => {
    if (!confirm('Are you sure you want to delete this credit record?')) {
      return;
    }

    try {
      await db.deleteCreditSale(creditId);
      await loadCreditSales();
      setSelectedCredit(null);
    } catch (error) {
      console.error('Error deleting credit:', error);
      setNotification({ type: 'error', message: 'Failed to delete credit record' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const filteredCredits = creditSales.filter(credit => {
    // Filter by status
    if (filterStatus !== 'all' && credit.status !== filterStatus) {
      return false;
    }
    
    // Filter by search term (name or mobile)
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase().trim();
      const matchesName = credit.customer_name.toLowerCase().includes(search);
      const matchesMobile = credit.customer_mobile.includes(search);
      return matchesName || matchesMobile;
    }
    
    return true;
  });

  const totalPending = creditSales
    .filter(c => c.status === 'pending')
    .reduce((sum, c) => sum + c.amount_pending, 0);

  // Pagination calculations
  const totalPages = Math.ceil(filteredCredits.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCredits = filteredCredits.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus]);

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

      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Credit Management</h2>
        <p className="text-slate-600">Track customers who have taken products on credit</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <User className="w-6 h-6" />
            </div>
          </div>
          <p className="text-amber-100 text-sm mb-1">Total Credit Customers</p>
          <p className="text-3xl font-bold">{creditSales.length}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <IndianRupee className="w-6 h-6" />
            </div>
          </div>
          <p className="text-red-100 text-sm mb-1">Total Pending Amount</p>
          <p className="text-3xl font-bold">₹{totalPending.toFixed(2)}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>
          <p className="text-green-100 text-sm mb-1">Pending Credits</p>
          <p className="text-3xl font-bold">{creditSales.filter(c => c.status === 'pending').length}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setFilterStatus('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            filterStatus === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All ({creditSales.length})
        </button>
        <button
          onClick={() => setFilterStatus('pending')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            filterStatus === 'pending'
              ? 'bg-amber-600 text-white'
              : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
          }`}
        >
          Pending ({creditSales.filter(c => c.status === 'pending').length})
        </button>
        <button
          onClick={() => setFilterStatus('paid')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            filterStatus === 'paid'
              ? 'bg-green-600 text-white'
              : 'bg-green-50 text-green-700 hover:bg-green-100'
          }`}
        >
          Paid ({creditSales.filter(c => c.status === 'paid').length})
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer name or phone number..."
            className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {searchTerm && (
          <p className="text-sm text-slate-600 mt-2">
            Found {filteredCredits.length} result{filteredCredits.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* Credit List */}
      <div className="grid grid-cols-2 gap-6">
        {filteredCredits.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-500">
            No credit records found
          </div>
        ) : (
          <>
            {paginatedCredits.map((credit) => (
            <div
              key={credit.id}
              className="bg-white rounded-xl p-6 border border-slate-200 hover:shadow-lg transition-all cursor-pointer"
              onClick={() => handleViewDetails(credit)}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{credit.customer_name}</h3>
                  <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                    <Phone className="w-4 h-4" />
                    {credit.customer_mobile}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    credit.status === 'paid'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {credit.status === 'paid' ? 'Paid' : 'Pending'}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <MapPin className="w-4 h-4" />
                  <span className="line-clamp-1">{credit.customer_address}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Calendar className="w-4 h-4" />
                  <span>{new Date(credit.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200">
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500 text-xs">Total</p>
                    <p className="font-bold text-slate-900">₹{credit.total_amount.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Paid</p>
                    <p className="font-bold text-green-600">₹{credit.amount_paid.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Pending</p>
                    <p className="font-bold text-red-600">₹{credit.amount_pending.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="col-span-full mt-6 flex flex-row items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredCredits.length)} of {filteredCredits.length} credit records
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
          </>
        )}
      </div>

      {/* Credit Details Modal */}
      {selectedCredit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSelectedCredit(null);
          }
        }}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <h2 className="text-xl font-bold text-slate-900">Credit Details</h2>
              <button
                onClick={() => setSelectedCredit(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Customer Info */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h3 className="font-semibold text-slate-900 mb-3">Customer Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Name:</span>
                    <span className="font-medium">{selectedCredit.customer_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Mobile:</span>
                    <span className="font-medium">{selectedCredit.customer_mobile}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Address:</span>
                    <span className="font-medium text-right">{selectedCredit.customer_address}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Date:</span>
                    <span className="font-medium">{new Date(selectedCredit.created_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Items Purchased */}
              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Items Purchased</h3>
                <div className="space-y-2">
                  {selectedCredit.items?.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                      <div>
                        <p className="font-medium">{item.product_name}</p>
                        <p className="text-sm text-slate-600">Qty: {item.quantity} × ₹{item.unit_price}</p>
                      </div>
                      <p className="font-bold">₹{item.subtotal.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Summary */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-700">Total Amount:</span>
                    <span className="font-bold text-lg">₹{selectedCredit.total_amount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-green-700">
                    <span>Amount Paid:</span>
                    <span className="font-bold">₹{selectedCredit.amount_paid.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-red-700 text-lg border-t border-amber-300 pt-2">
                    <span className="font-semibold">Amount Pending:</span>
                    <span className="font-bold">₹{selectedCredit.amount_pending.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Transaction History */}
              {selectedCredit.transactions && selectedCredit.transactions.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-900 mb-3">Transaction History</h3>
                  <div className="space-y-2">
                    {selectedCredit.transactions.map((transaction: any) => (
                      <div 
                        key={transaction.id} 
                        className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-all ${
                          transaction.type === 'payment' 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-red-50 border-red-200'
                        }`}
                        onClick={() => transaction.type === 'purchase' && handleViewTransactionItems(transaction)}
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex-1">
                            <p className={`font-medium ${transaction.type === 'payment' ? 'text-green-900' : 'text-red-900'}`}>
                              {transaction.type === 'payment' ? '💰 Payment Received' : '🛒 New Purchase'}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              {new Date(transaction.created_at).toLocaleString()}
                              {transaction.type === 'payment' && transaction.payment_method && ` • ${transaction.payment_method}`}
                            </p>
                            {transaction.notes && <p className="text-xs text-slate-600 mt-1">Note: {transaction.notes}</p>}
                            {transaction.type === 'purchase' && (
                              <p className="text-xs text-blue-600 mt-1">Click to view items →</p>
                            )}
                          </div>
                          <div className={`font-bold text-lg ${transaction.type === 'payment' ? 'text-green-700' : 'text-red-700'}`}>
                            {transaction.type === 'payment' ? '-' : '+'}₹{transaction.amount.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                {selectedCredit.status === 'pending' && (
                  <button
                    onClick={() => setShowPaymentModal(true)}
                    className="flex-1 bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Add Payment
                  </button>
                )}
                {selectedCredit.status === 'paid' && (
                  <button
                    onClick={() => handleDeleteCredit(selectedCredit.id)}
                    className="flex-1 bg-red-600 text-white py-3 rounded-lg font-medium hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-5 h-5" />
                    Delete Record
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showPaymentModal && selectedCredit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowPaymentModal(false);
            setPaymentAmount('');
            setPaymentNotes('');
          }
        }}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Add Payment</h2>
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentAmount('');
                  setPaymentNotes('');
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-amber-800">
                  Pending Amount: <span className="font-bold text-lg">₹{selectedCredit.amount_pending.toFixed(2)}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Amount *
                </label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  placeholder="Enter amount"
                  min="0"
                  max={selectedCredit.amount_pending}
                  step="0.01"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  placeholder="Add payment notes"
                  rows={2}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPaymentAmount('');
                    setPaymentNotes('');
                  }}
                  className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddPayment}
                  className="flex-1 bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition-all"
                >
                  Add Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Items Modal */}
      {selectedTransaction && transactionItems.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-4" onClick={() => setSelectedTransaction(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <ShoppingBag className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Purchase Details</h2>
                  <p className="text-sm text-slate-600">{new Date(selectedTransaction.created_at).toLocaleString()}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTransaction(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="space-y-3 mb-4">
                {transactionItems.map((item: any) => (
                  <div key={item.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{item.product_name}</p>
                      <p className="text-sm text-slate-600">
                        Qty: {item.quantity} × ₹{item.unit_price.toFixed(2)}
                      </p>
                    </div>
                    <p className="font-bold text-lg text-slate-900">₹{item.subtotal.toFixed(2)}</p>
                  </div>
                ))}
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-700">Purchase Total:</span>
                  <span className="font-bold text-xl text-red-700">₹{selectedTransaction.amount.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={() => setSelectedTransaction(null)}
                className="w-full mt-4 px-4 py-3 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
