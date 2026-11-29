import React, { useState, useEffect } from 'react';
import {
  FileText,
  Check,
  X,
  User,
  Package,
  Calendar,
  IndianRupee,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getFarmerTransactions } from '../../services/farmerService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getToken = () => {
  try {
    const user = JSON.parse(localStorage.getItem('agripulse_user'));
    return user?.accessToken || null;
  } catch {
    return null;
  }
};

export const FarmerTransactions = () => {
  const { showToast } = useApp();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFarmerSales = async () => {
    try {
      setLoading(true);
      const res = await getFarmerTransactions();
      if (res.success && res.data) {
        setTransactions(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch transactions, using mock sales history:', err.message);
      setTransactions([
        {
          id: 'tx-mock-1',
          buyerId: 'buyer-1',
          listingId: 'mock-1',
          quantity: 100,
          totalPrice: 240000,
          status: 'completed',
          createdAt: new Date().toISOString(),
          cropName: 'Onion',
          buyerName: 'Gupta Traders'
        },
        {
          id: 'tx-mock-2',
          buyerId: 'buyer-2',
          listingId: 'mock-1',
          quantity: 50,
          totalPrice: 120000,
          status: 'pending',
          createdAt: new Date().toISOString(),
          cropName: 'Onion',
          buyerName: 'Surat Agritech Ltd'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmerSales();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    try {
      const res = await fetch(`${API_URL}/marketplace/transactions/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ status })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update transaction status');
      }

      showToast(`Transaction marked as ${status}`);
      fetchFarmerSales();
    } catch (err) {
      showToast(err.message || 'Operation failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-gray-800">
        <h2 className="text-xl font-bold text-white font-tech flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#00FF88]" />
          Sales / Transactions
        </h2>
        <p className="text-xs text-gray-400">
          Track completed deals, manage active orders, and update shipping/completion status.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-[#00FF88] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-800 rounded-2xl">
          <FileText className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-semibold">No sales transactions found yet.</p>
        </div>
      ) : (
        <div className="glass-panel overflow-x-auto rounded-2xl border border-gray-800">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-900/40 text-gray-400 text-[10px] uppercase font-bold tracking-wider">
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Buyer</th>
                <th className="p-4">Quantity</th>
                <th className="p-4">Total Price</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-gray-800/60 hover:bg-gray-900/20 text-xs text-gray-300">
                  <td className="p-4 font-mono text-[11px] text-cyan-400">
                    {tx.id.substring(0, 8)}...
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-gray-400" />
                      <span>{tx.buyerName || `Trader #${tx.buyerId.substring(0, 5)}`}</span>
                    </div>
                  </td>
                  <td className="p-4 font-bold text-white">
                    {tx.quantity} Quintals
                  </td>
                  <td className="p-4 font-extrabold text-[#00FF88]">
                    ₹{tx.totalPrice?.toLocaleString('en-IN') || 0}
                  </td>
                  <td className="p-4 font-mono text-gray-400">
                    {tx.createdAt?.split('T')[0]}
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase border ${
                      tx.status === 'completed'
                        ? 'bg-emerald-500/20 text-[#00FF88] border-emerald-500/40'
                        : tx.status === 'cancelled'
                        ? 'bg-red-500/20 text-red-400 border-red-500/40'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    }`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {tx.status === 'pending' && (
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => handleUpdateStatus(tx.id, 'completed')}
                          className="p-1.5 rounded-lg bg-emerald-950 text-[#00FF88] border border-emerald-500/35 hover:bg-emerald-900 transition-all"
                          title="Mark Completed"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(tx.id, 'cancelled')}
                          className="p-1.5 rounded-lg bg-red-950 text-red-400 border border-red-500/35 hover:bg-red-900 transition-all"
                          title="Cancel Order"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {tx.status === 'completed' && (
                      <span className="text-[10px] text-gray-500 italic">No actions</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
