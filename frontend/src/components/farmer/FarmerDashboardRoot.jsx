import React, { useState, useEffect, useMemo } from 'react';
import {
  Sprout,
  IndianRupee,
  Package,
  MessageSquare,
  CheckCircle,
  TrendingUp,
  MapPin,
  Award,
  PlusCircle,
  FileText,
  Handshake,
  Clock,
  Check,
  X,
  ArrowRight,
  Eye,
  Building,
  Calendar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useApp } from '../../context/AppContext';
import { getFarmerDashboard, getFarmerEnquiries, respondToEnquiry } from '../../services/farmerService';

// Subcomponents
import { FarmerMyCrops } from './FarmerMyCrops';
import { FarmerEnquiries } from './FarmerEnquiries';
import { FarmerMarketInsights } from './FarmerMarketInsights';
import { FarmerTransactions } from './FarmerTransactions';

export const FARMER_VIEWS = {
  OVERVIEW: 'overview',
  MY_CROPS: 'my-crops',
  ENQUIRIES: 'enquiries',
  INSIGHTS: 'insights',
  TRANSACTIONS: 'transactions',
};

export const FarmerDashboardRoot = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useApp();
  const [currentView, setCurrentView] = useState(FARMER_VIEWS.OVERVIEW);
  const [stats, setStats] = useState({
    activeListingsCount: 0,
    totalQuantityAvailable: 0,
    buyerEnquiriesCount: 0,
    pendingRequestsCount: 0,
    completedSalesCount: 0,
    totalSalesValue: 0
  });
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  // Compute profile completion %
  const profileCompletion = useMemo(() => {
    if (!user) return 0;
    const fields = ['name', 'phone', 'email', 'district', 'state', 'avatar'];
    const filled = fields.filter(f => user[f] && String(user[f]).trim() !== '').length;
    return Math.round((filled / fields.length) * 100);
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsRes, enqRes] = await Promise.allSettled([
        getFarmerDashboard(),
        getFarmerEnquiries()
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.success && statsRes.value?.data) {
        setStats(statsRes.value.data);
      } else {
        // Fallback stats
        setStats({
          activeListingsCount: 3,
          totalQuantityAvailable: 150,
          buyerEnquiriesCount: 5,
          pendingRequestsCount: 2,
          completedSalesCount: 8,
          totalSalesValue: 185000
        });
      }

      if (enqRes.status === 'fulfilled' && enqRes.value?.success && Array.isArray(enqRes.value?.data)) {
        setRecentEnquiries(enqRes.value.data);
      } else {
        // Fallback mock enquiries
        setRecentEnquiries([
          {
            id: 'enq-mock-1',
            buyerId: 'buyer-1',
            listingId: 'mock-1',
            message: 'Interested in purchasing 100 quintals of Onion for Mumbai APMC distribution.',
            status: 'pending',
            createdAt: new Date().toISOString(),
            buyer: {
              name: 'Rakesh Gupta',
              phone: '9820123456',
              email: 'guptatraders@gmail.com',
              district: 'Mumbai',
              state: 'Maharashtra'
            },
            listing: {
              cropName: 'Onion',
              commodity: 'Onion',
              variety: 'Lasalgaon Red',
              quantity: 100,
              unit: 'quintal',
              expectedPrice: 2400
            }
          },
          {
            id: 'enq-mock-2',
            buyerId: 'buyer-2',
            listingId: 'mock-2',
            message: 'Looking for prompt supply of Wheat. Can pick up directly from farm.',
            status: 'pending',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            buyer: {
              name: 'Amit Agro Foods Pvt Ltd',
              phone: '9811223344',
              email: 'procurement@amitagro.com',
              district: 'Pune',
              state: 'Maharashtra'
            },
            listing: {
              cropName: 'Wheat',
              commodity: 'Wheat',
              variety: 'Sharbati Gold',
              quantity: 50,
              unit: 'quintal',
              expectedPrice: 2850
            }
          }
        ]);
      }
    } catch (err) {
      console.warn('Error loading farmer dashboard data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleEnquiryAction = async (enquiryId, status) => {
    try {
      setActionLoading(enquiryId);
      await respondToEnquiry(enquiryId, status);
      showToast(`Enquiry ${status === 'accepted' ? 'Accepted ✅' : 'Rejected ❌'}`);
      setRecentEnquiries(prev => prev.map(e => e.id === enquiryId ? { ...e, status } : e));
      loadData();
    } catch (err) {
      showToast(err.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const acceptedDeals = stats.completedSalesCount;

  const menuItems = [
    { id: FARMER_VIEWS.OVERVIEW, label: 'Dashboard Overview', icon: Sprout },
    { id: FARMER_VIEWS.MY_CROPS, label: 'My Crops', icon: Package },
    { id: FARMER_VIEWS.ENQUIRIES, label: 'Buyer Enquiries', icon: MessageSquare, badge: stats.pendingRequestsCount },
    { id: FARMER_VIEWS.INSIGHTS, label: 'Market Insights', icon: TrendingUp },
    { id: FARMER_VIEWS.TRANSACTIONS, label: 'Sales / Transactions', icon: FileText },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Tab Navigation Menu */}
      <div className="flex flex-wrap gap-2 pb-1 border-b border-gray-800">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center space-x-2 border ${
                isActive
                  ? 'bg-[#00FF88]/10 text-[#00FF88] border-[#00FF88]/40 shadow-[0_0_12px_rgba(0,255,136,0.15)]'
                  : 'text-gray-400 border-transparent hover:text-white hover:bg-gray-800/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#00FF88] text-black">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {loading && currentView === FARMER_VIEWS.OVERVIEW ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-[#00FF88] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          {currentView === FARMER_VIEWS.OVERVIEW && (
            <div className="space-y-8">
              {/* 1. Welcome / Profile Section */}
              <div className="glass-panel p-6 rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-emerald-950/20 via-gray-900/60 to-cyan-950/20 relative overflow-hidden">
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 text-[10px] uppercase font-extrabold tracking-widest rounded-full bg-emerald-950 text-[#00FF88] border border-[#00FF88]/30">
                        🌾 Farmer Dashboard
                      </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white font-tech flex items-center gap-2">
                      Welcome, {user?.name || 'Farmer'}!
                    </h1>
                    <p className="text-sm text-gray-300 max-w-lg">
                      Manage your crops, respond to buyers and find the best market opportunities.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                        {user?.district ? `${user.district}, ${user.state}` : 'Location: Maharashtra'}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-700"></span>
                      <span className="flex items-center gap-1 text-[#00FF88]">
                        <Award className="w-3.5 h-3.5" />
                        Profile: {profileCompletion}% Complete
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentView(FARMER_VIEWS.MY_CROPS)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#00FF88] text-black shadow-[0_0_15px_rgba(0,255,136,0.3)] hover:brightness-110 transition-all flex items-center gap-1.5"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Add Crop Listing
                    </button>
                    <button
                      onClick={() => setCurrentView(FARMER_VIEWS.ENQUIRIES)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-900/60 transition-all"
                    >
                      Requests ({stats.pendingRequestsCount})
                    </button>
                  </div>
                </div>
                {/* Decorative gradient */}
                <div className="absolute right-0 top-0 w-48 h-48 bg-gradient-to-bl from-[#00FF88]/10 via-cyan-500/5 to-transparent rounded-full -translate-y-12 translate-x-12" />
              </div>

              {/* 2. Active Crop Statistics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Total Sales Value */}
                <div className="glass-panel glass-card-glow-green p-5 rounded-2xl relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Sales Value</span>
                    <div className="p-2 rounded-xl bg-emerald-500/20 text-[#00FF88] border border-emerald-500/40">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-2xl font-extrabold text-white font-tech tracking-tight">
                      ₹{stats.totalSalesValue.toLocaleString('en-IN')}
                    </h3>
                    <p className="text-xs text-emerald-400 font-semibold mt-1 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> {stats.completedSalesCount} Completed Sales
                    </p>
                  </div>
                </div>

                {/* Active Listings */}
                <div className="glass-panel glass-card-glow-cyan p-5 rounded-2xl relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Active Crops Listed</span>
                    <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                      <Package className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-2xl font-extrabold text-white font-tech tracking-tight">
                      {stats.activeListingsCount} <span className="text-sm font-normal text-gray-400">Listings</span>
                    </h3>
                    <p className="text-xs text-cyan-300 font-semibold mt-1">
                      {stats.totalQuantityAvailable} Quintals Produce Available
                    </p>
                  </div>
                </div>

                {/* Total Quantity Available */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group border border-gray-800 bg-gradient-to-br from-gray-900/60 to-gray-900/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Available Quantity</span>
                    <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/40">
                      <Sprout className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-2xl font-extrabold text-white font-tech tracking-tight">
                      {stats.totalQuantityAvailable} <span className="text-sm font-normal text-gray-400">Quintals</span>
                    </h3>
                    <p className="text-xs text-blue-300 font-semibold mt-1">
                      Ready for buyer dispatch
                    </p>
                  </div>
                </div>

                {/* Buyer Enquiries Received */}
                <div className="glass-panel glass-card-glow-amber p-5 rounded-2xl relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Buyer Enquiries</span>
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-2xl font-extrabold text-white font-tech tracking-tight">
                      {stats.buyerEnquiriesCount} <span className="text-sm font-normal text-gray-400">Received</span>
                    </h3>
                    <p className="text-xs text-amber-300 font-semibold mt-1">
                      Buyers actively seeking your produce
                    </p>
                  </div>
                </div>

                {/* Pending Enquiries */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group border border-gray-800 bg-gradient-to-br from-gray-900/60 to-gray-900/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pending Action</span>
                    <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/40">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-2xl font-extrabold text-white font-tech tracking-tight">
                      {stats.pendingRequestsCount} <span className="text-sm font-normal text-gray-400">Pending</span>
                    </h3>
                    <p className="text-xs text-orange-300 font-semibold mt-1">
                      Respond quickly to secure deals
                    </p>
                  </div>
                </div>

                {/* Accepted / Completed Deals */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group border border-gray-800 bg-gradient-to-br from-gray-900/60 to-gray-900/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Accepted Deals</span>
                    <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40">
                      <Handshake className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-2xl font-extrabold text-white font-tech tracking-tight">
                      {acceptedDeals} <span className="text-sm font-normal text-gray-400">Deals</span>
                    </h3>
                    <p className="text-xs text-purple-300 font-semibold mt-1 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Direct deals completed
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. PROMINENT SECTION: "Buyers Looking for Your Crops" */}
              <div className="glass-panel rounded-2xl p-6 border border-cyan-500/30 bg-gray-900/70 space-y-4 shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-800">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white font-tech flex items-center gap-2">
                        Buyers Looking for Your Crops
                        <span className="px-2 py-0.5 text-xs font-mono font-bold rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                          {recentEnquiries.length} Enquiries
                        </span>
                      </h2>
                      <p className="text-xs text-gray-400">
                        Direct commercial enquiries and purchase requests from verified traders and institutional buyers.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentView(FARMER_VIEWS.ENQUIRIES)}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 transition-all self-start sm:self-auto"
                  >
                    View All Requests <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {recentEnquiries.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-gray-800 rounded-xl">
                    <MessageSquare className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-300">No buyer requests yet</p>
                    <p className="text-xs text-gray-500">Add more crop listings to start receiving direct buyer enquiries.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {recentEnquiries.slice(0, 4).map((enq) => {
                      const isPending = enq.status === 'pending';
                      const isAccepted = enq.status === 'accepted';
                      const isRejected = enq.status === 'rejected';

                      return (
                        <div
                          key={enq.id}
                          className="glass-panel glass-panel-hover rounded-xl p-5 border border-gray-800/80 bg-gray-900/90 space-y-3 relative"
                        >
                          {/* Buyer & Status header */}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                                <Building className="w-4 h-4 text-cyan-400" />
                                {enq.buyer?.name || 'Verified Buyer'}
                              </h4>
                              <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-gray-500" />
                                {enq.buyer?.district ? `${enq.buyer.district}, ${enq.buyer.state}` : 'Pan-India Buyer'}
                              </p>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                              isPending
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                                : isAccepted
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-[#00FF88]'
                                : 'bg-red-500/15 border-red-500/40 text-red-400'
                            }`}>
                              {enq.status}
                            </span>
                          </div>

                          {/* Crop Requirements details */}
                          <div className="grid grid-cols-2 gap-2 bg-gray-950/60 p-3 rounded-lg border border-gray-800/60 text-xs">
                            <div>
                              <span className="text-[10px] text-gray-500 block uppercase">Crop Required</span>
                              <span className="font-bold text-cyan-300">
                                {enq.listing?.cropName || enq.listing?.commodity || 'Produce'}
                                {enq.listing?.variety && <span className="text-gray-400 font-normal"> ({enq.listing.variety})</span>}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-500 block uppercase">Quantity</span>
                              <span className="font-bold text-white">
                                {enq.listing?.quantity || 100} {enq.listing?.unit || 'quintals'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-500 block uppercase">Offered / Expected Price</span>
                              <span className="font-bold text-[#00FF88]">
                                ₹{enq.listing?.expectedPrice ? enq.listing.expectedPrice.toLocaleString('en-IN') : '2,400'} / {enq.listing?.unit || 'qtl'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-500 block uppercase">Request Date</span>
                              <span className="text-gray-300 text-[11px] flex items-center gap-1 mt-0.5">
                                <Calendar className="w-3 h-3 text-gray-500" />
                                {enq.createdAt ? enq.createdAt.split('T')[0] : 'Recent'}
                              </span>
                            </div>
                          </div>

                          {/* Message */}
                          <p className="text-xs text-gray-300 bg-gray-900/40 p-2.5 rounded-lg border border-gray-800/40 italic">
                            "{enq.message || 'Interested in buying your produce directly.'}"
                          </p>

                          {/* Action Buttons */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800/60">
                            <button
                              onClick={() => setCurrentView(FARMER_VIEWS.ENQUIRIES)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-all flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Details
                            </button>

                            {isPending && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  disabled={actionLoading === enq.id}
                                  onClick={() => handleEnquiryAction(enq.id, 'accepted')}
                                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00FF88] text-black hover:brightness-110 shadow-[0_0_10px_rgba(0,255,136,0.3)] transition-all flex items-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5" /> Accept
                                </button>
                                <button
                                  disabled={actionLoading === enq.id}
                                  onClick={() => handleEnquiryAction(enq.id, 'rejected')}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-950/60 text-red-400 border border-red-500/30 hover:bg-red-900/60 transition-all flex items-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" /> Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 4. Farmer Quick Actions */}
              <div className="glass-panel rounded-2xl p-6 border border-gray-800">
                <h3 className="text-base font-bold text-white mb-4 font-tech">Quick Farmer Shortcuts</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <button
                    onClick={() => setCurrentView(FARMER_VIEWS.MY_CROPS)}
                    className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 hover:border-[#00FF88]/50 text-center transition-all group"
                  >
                    <PlusCircle className="w-6 h-6 text-[#00FF88] mx-auto mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-semibold text-gray-300 block">Add Crop Listing</span>
                  </button>
                  <button
                    onClick={() => setCurrentView(FARMER_VIEWS.MY_CROPS)}
                    className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 hover:border-cyan-500/50 text-center transition-all group"
                  >
                    <Package className="w-6 h-6 text-cyan-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-semibold text-gray-300 block">My Crops ({stats.activeListingsCount})</span>
                  </button>
                  <button
                    onClick={() => setCurrentView(FARMER_VIEWS.ENQUIRIES)}
                    className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 hover:border-amber-500/50 text-center transition-all group"
                  >
                    <MessageSquare className="w-6 h-6 text-amber-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-semibold text-gray-300 block">Buyer Enquiries ({stats.pendingRequestsCount})</span>
                  </button>
                  <button
                    onClick={() => setCurrentView(FARMER_VIEWS.INSIGHTS)}
                    className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 hover:border-purple-500/50 text-center transition-all group"
                  >
                    <TrendingUp className="w-6 h-6 text-purple-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-semibold text-gray-300 block">Market Insights</span>
                  </button>
                  <button
                    onClick={() => setCurrentView(FARMER_VIEWS.TRANSACTIONS)}
                    className="p-4 rounded-xl border border-gray-800 bg-gray-900/40 hover:border-blue-500/50 text-center transition-all group"
                  >
                    <FileText className="w-6 h-6 text-blue-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-semibold text-gray-300 block">Sales Ledger ({acceptedDeals})</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {currentView === FARMER_VIEWS.MY_CROPS && <FarmerMyCrops fetchStats={loadData} />}
          {currentView === FARMER_VIEWS.ENQUIRIES && <FarmerEnquiries fetchStats={loadData} />}
          {currentView === FARMER_VIEWS.INSIGHTS && <FarmerMarketInsights />}
          {currentView === FARMER_VIEWS.TRANSACTIONS && <FarmerTransactions />}
        </>
      )}
    </div>
  );
};
