import React, { useState, useEffect } from 'react';
import {
  ListChecks,
  Users,
  SendHorizonal,
  ShoppingBag,
  PlusCircle,
  Search,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Zap,
  Sprout,
  MapPin,
  Tag,
  Award,
  Send,
  Eye,
  Building
} from 'lucide-react';
import { useBuyer, BUYER_VIEWS } from '../../../context/BuyerContext';
import { useAuth } from '../../../context/AuthContext';
import { browseListings } from '../../../services/buyerService';
import { StatCard } from '../shared/StatCard';
import { LoadingState, EmptyState } from '../shared/StateComponents';
import { QuantityProgress } from '../shared/QuantityProgress';

const STATUS_CONFIG = {
  Active: { color: 'text-cyan-400', bg: 'bg-cyan-500/15 border-cyan-500/30', icon: Zap },
  'Partially Matched': { color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30', icon: AlertCircle },
  'Fully Matched': { color: 'text-[#00FF88]', bg: 'bg-emerald-500/15 border-emerald-500/30', icon: CheckCircle2 },
  Completed: { color: 'text-gray-400', bg: 'bg-gray-700/30 border-gray-600/30', icon: CheckCircle2 },
  Cancelled: { color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30', icon: XCircle },
};

const RequirementRow = ({ req, onView }) => {
  const cfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.Active;
  const StatusIcon = cfg.icon;
  const pct = req.quantityKg > 0 ? Math.min(100, (req.matchedQtyKg / req.quantityKg) * 100) : 0;

  return (
    <div className="glass-panel glass-panel-hover rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h4 className="font-bold text-white text-sm">{req.crop}</h4>
          {req.variety && <span className="text-xs text-gray-500">· {req.variety}</span>}
          <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.bg} ${cfg.color}`}>
            <StatusIcon className="w-3 h-3" />
            {req.status}
          </span>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-gray-400">
          <span>{req.quantityKg.toLocaleString('en-IN')} kg required</span>
          <span>₹{req.maxPricePerKg}/kg max</span>
          <span>{req.farmerCount} farmer{req.farmerCount !== 1 ? 's' : ''}</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />By {req.neededBy}</span>
        </div>
        <QuantityProgress
          requiredQtyKg={req.quantityKg}
          matchedQtyKg={req.matchedQtyKg}
          remainingQtyKg={Math.max(0, req.quantityKg - req.matchedQtyKg)}
          progressPct={pct}
          isFullyMatched={pct >= 100}
          compact
        />
      </div>
      <button
        onClick={() => onView(req)}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-bold hover:bg-cyan-500/20 transition-all whitespace-nowrap"
      >
        View <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const BuyerHome = () => {
  const { user } = useAuth();
  const {
    requirements,
    requests,
    orders,
    loading,
    navigate,
    loadRequirements,
    loadRequests,
    loadOrders,
    setActiveRequirement,
    setActiveFarmer,
  } = useBuyer();

  const [apiStats, setApiStats] = useState(null);
  const [availableListings, setAvailableListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);

  useEffect(() => {
    loadRequirements();
    loadRequests();
    loadOrders();

    const fetchBuyerStats = async () => {
      try {
        const token = user?.accessToken || JSON.parse(localStorage.getItem('agripulse_user'))?.accessToken;
        if (!token) return;
        const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/dashboard/buyer`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.data) setApiStats(data.data);
        }
      } catch (err) {
        console.warn('Could not fetch buyer stats from API:', err.message);
      }
    };

    const fetchListings = async () => {
      try {
        setListingsLoading(true);
        const result = await browseListings();
        if (result && Array.isArray(result.farmers)) {
          // Normalize listings from either real backend listings or mock farmers
          const items = [];
          result.farmers.forEach(item => {
            if (item.crops && Array.isArray(item.crops)) {
              // Mock structure where item is farmer with crops array
              item.crops.forEach(c => {
                items.push({
                  id: c.id || `c-${item.id}-${c.cropName}`,
                  farmerName: item.name,
                  farmerPhone: item.phone,
                  farmerLocation: `${item.district || 'Nashik'}, ${item.state || 'Maharashtra'}`,
                  distanceKm: item.distanceKm,
                  cropName: c.cropName,
                  variety: c.variety || 'Local Grade A',
                  quantity: c.availableQty || 100,
                  unit: c.unit || 'quintal',
                  expectedPrice: c.pricePerKg ? c.pricePerKg * 100 : 2400, // per quintal or kg
                  priceDisplay: c.pricePerKg ? `₹${c.pricePerKg}/kg` : `₹2,400/qtl`,
                  qualityGrade: c.qualityGrade || c.grade || 'Grade A',
                  availabilityStatus: c.status || 'Available',
                  rating: item.rating || 4.8,
                  farmerObj: item
                });
              });
            } else {
              // Real backend cropListing structure
              items.push({
                id: item.id,
                farmerName: item.farmer?.name || 'Farmer',
                farmerPhone: item.farmer?.phone || '',
                farmerLocation: `${item.district || item.farmer?.district || 'Nashik'}, ${item.state || item.farmer?.state || 'Maharashtra'}`,
                distanceKm: item.distanceKm || 25,
                cropName: item.cropName || item.commodity,
                variety: item.variety || 'Standard',
                quantity: item.quantity || 100,
                unit: item.unit || 'quintal',
                expectedPrice: item.expectedPrice || 2400,
                priceDisplay: `₹${(item.expectedPrice || 2400).toLocaleString('en-IN')}/${item.unit || 'qtl'}`,
                qualityGrade: item.qualityGrade || 'Premium Grade A',
                availabilityStatus: item.availabilityStatus === 'available' ? 'Available' : item.availabilityStatus,
                rating: 4.9,
                farmerObj: item.farmer
              });
            }
          });
          setAvailableListings(items);
        }
      } catch (err) {
        console.warn('Could not load crop listings for buyer home:', err.message);
      } finally {
        setListingsLoading(false);
      }
    };

    fetchBuyerStats();
    fetchListings();
  }, [user]);

  const activeReqs = apiStats?.activeCropSearches ?? requirements.filter((r) => r.status === 'Active').length;
  const matchingFarmers = requirements.reduce((s, r) => s + (r.farmerCount || 0), 0);
  const pendingReqs = apiStats?.pendingRequests ?? requests.filter((r) => r.status === 'Pending').length;
  const activeOrdersCount = apiStats?.activeOrders ?? orders.filter((o) => o.status === 'Active').length;
  const completedOrdersCount = apiStats?.completedPurchases ?? orders.filter((o) => o.status === 'Completed').length;
  const totalPurchaseValue = apiStats?.totalPurchaseValue ?? 0;

  const recentRequirements = [...requirements].slice(0, 4);

  const handleViewRequirement = (req) => {
    setActiveRequirement(req);
    navigate(BUYER_VIEWS.MATCHING_FARMERS, { requirement: req });
  };

  const handleViewFarmer = (item) => {
    if (item.farmerObj) {
      setActiveFarmer(item.farmerObj);
      navigate(BUYER_VIEWS.FARMER_DETAILS, { farmer: item.farmerObj });
    } else {
      navigate(BUYER_VIEWS.FIND_FARMERS);
    }
  };

  const handleSendEnquiry = (item) => {
    if (item.farmerObj) {
      setActiveFarmer(item.farmerObj);
      navigate(BUYER_VIEWS.FARMER_DETAILS, { farmer: item.farmerObj });
    } else {
      navigate(BUYER_VIEWS.FIND_FARMERS);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. Welcome Banner */}
      <div className="glass-panel glass-card-glow-green rounded-2xl p-6 relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-[#00FF88] text-sm font-bold font-mono tracking-wider mb-1 flex items-center gap-2">
            <span>🏪 BUYER DASHBOARD</span>
            {user?.district && <span className="text-gray-400">· {user.district}, {user.state}</span>}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-tech">
            Welcome back, {user?.name?.split(' ')[0] || 'Buyer'}! 👋
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Find trusted farmers, compare prices and source fresh produce directly.
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <button
              id="btn-create-requirement"
              onClick={() => navigate(BUYER_VIEWS.CREATE_REQUIREMENT)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00FF88] to-emerald-500 text-black text-sm font-extrabold hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,255,136,0.35)]"
            >
              <PlusCircle className="w-4 h-4" />
              Create Requirement
            </button>
            <button
              id="btn-find-farmers"
              onClick={() => navigate(BUYER_VIEWS.FIND_FARMERS)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 text-sm font-bold hover:bg-cyan-500/25 transition-all"
            >
              <Search className="w-4 h-4" />
              Browse Farmer Marketplace
            </button>
          </div>
        </div>
        {/* Decorative */}
        <div className="absolute right-0 top-0 w-48 h-48 bg-gradient-to-bl from-[#00FF88]/10 via-cyan-500/5 to-transparent rounded-full -translate-y-12 translate-x-12" />
      </div>

      {/* 2. Stat Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={ListChecks}
          label="Active Requirements"
          value={loading.requirements ? '—' : activeReqs}
          sub="In active sourcing"
          color="cyan"
          onClick={() => navigate(BUYER_VIEWS.MY_REQUIREMENTS)}
        />
        <StatCard
          icon={Users}
          label="Matching Farmers"
          value={loading.requirements ? '—' : matchingFarmers}
          sub="Across crop requirements"
          color="green"
          onClick={() => navigate(BUYER_VIEWS.FIND_FARMERS)}
        />
        <StatCard
          icon={SendHorizonal}
          label="Pending Requests"
          value={loading.requests ? '—' : pendingReqs}
          sub="Awaiting farmer confirmation"
          color="amber"
          onClick={() => navigate(BUYER_VIEWS.PURCHASE_REQUESTS)}
        />
        <StatCard
          icon={ShoppingBag}
          label="Orders / Value"
          value={loading.orders ? '—' : `${activeOrdersCount} Active / ₹${totalPurchaseValue.toLocaleString('en-IN')}`}
          sub={`${completedOrdersCount} Completed Purchases`}
          color="purple"
          onClick={() => navigate(BUYER_VIEWS.ORDERS)}
        />
      </div>

      {/* 3. PROMINENT SECTION: "Farmers & Crops Available" */}
      <div className="glass-panel rounded-2xl p-6 border border-emerald-500/30 bg-gray-900/70 space-y-4 shadow-[0_0_30px_rgba(0,255,136,0.08)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-[#00FF88] border border-emerald-500/40">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white font-tech flex items-center gap-2">
                Farmers & Crops Available
                <span className="px-2 py-0.5 text-xs font-mono font-bold rounded-full bg-emerald-950 text-[#00FF88] border border-emerald-500/30">
                  {availableListings.length} Active Listings
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Direct fresh farm produce available right now for bulk purchase and dispatch.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(BUYER_VIEWS.FIND_FARMERS)}
            className="text-xs text-[#00FF88] hover:text-emerald-300 font-bold flex items-center gap-1 transition-all self-start sm:self-auto"
          >
            Explore All Farmers <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {listingsLoading ? (
          <LoadingState message="Loading available farm crops..." />
        ) : availableListings.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-gray-800 rounded-xl">
            <Sprout className="w-10 h-10 text-gray-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-300">No farmer listings available right now</p>
            <p className="text-xs text-gray-500">Check back soon or post a requirement for farmers to respond.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {availableListings.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="glass-panel glass-panel-hover rounded-xl p-5 border border-gray-800/80 bg-gray-900/90 flex flex-col justify-between space-y-3"
              >
                <div>
                  {/* Farmer Name & Availability Status */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-emerald-400" />
                        {item.farmerName}
                      </h4>
                      <p className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-cyan-400" />
                        {item.farmerLocation}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/40 text-[#00FF88] uppercase tracking-wider">
                      {item.availabilityStatus}
                    </span>
                  </div>

                  {/* Crop Specifications Table */}
                  <div className="bg-gray-950/60 p-3 rounded-lg border border-gray-800/60 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Crop & Variety:</span>
                      <span className="font-bold text-cyan-300">
                        {item.cropName} <span className="text-gray-400 font-normal">({item.variety})</span>
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Available Quantity:</span>
                      <span className="font-bold text-white">{item.quantity} {item.unit}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Asking Price:</span>
                      <span className="font-bold text-[#00FF88] font-mono">{item.priceDisplay}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Quality Grade:</span>
                      <span className="px-1.5 py-0.2 rounded bg-gray-800 text-[10px] text-amber-300 font-bold border border-amber-500/20">
                        {item.qualityGrade}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-800/60">
                  <button
                    onClick={() => handleViewFarmer(item)}
                    className="flex-1 py-2 rounded-lg text-xs font-semibold text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 border border-cyan-500/30 transition-all flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Farmer
                  </button>
                  <button
                    onClick={() => handleSendEnquiry(item)}
                    className="flex-1 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-[#00FF88] to-emerald-500 text-black hover:brightness-110 shadow-[0_0_10px_rgba(0,255,136,0.3)] transition-all flex items-center justify-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Enquiry
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Search, label: 'Find Farmers', view: BUYER_VIEWS.FIND_FARMERS, color: 'text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10' },
          { icon: PlusCircle, label: 'New Requirement', view: BUYER_VIEWS.CREATE_REQUIREMENT, color: 'text-[#00FF88] border-[#00FF88]/30 hover:bg-[#00FF88]/10' },
          { icon: ListChecks, label: 'My Requirements', view: BUYER_VIEWS.MY_REQUIREMENTS, color: 'text-amber-400 border-amber-500/30 hover:bg-amber-500/10' },
          { icon: ShoppingBag, label: 'My Orders', view: BUYER_VIEWS.ORDERS, color: 'text-purple-400 border-purple-500/30 hover:bg-purple-500/10' },
        ].map(({ icon: Icon, label, view, color }) => (
          <button
            key={view}
            onClick={() => navigate(view)}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border glass-panel text-sm font-semibold transition-all ${color}`}
          >
            <Icon className="w-5 h-5" />
            {label}
          </button>
        ))}
      </div>

      {/* 5. Recent Requirements */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-white font-tech flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#00FF88]" />
            My Crop Requirements
          </h2>
          <button
            onClick={() => navigate(BUYER_VIEWS.MY_REQUIREMENTS)}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
          >
            View all <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {loading.requirements ? (
          <LoadingState message="Loading your requirements..." />
        ) : recentRequirements.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No requirements yet"
            message="Create your first bulk crop requirement to start matching with farmers."
            action={{ label: 'Create Requirement', onClick: () => navigate(BUYER_VIEWS.CREATE_REQUIREMENT) }}
          />
        ) : (
          <div className="space-y-3">
            {recentRequirements.map((req) => (
              <RequirementRow key={req.id} req={req} onView={handleViewRequirement} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
