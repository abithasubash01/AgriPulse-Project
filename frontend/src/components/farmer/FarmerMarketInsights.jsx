import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Award,
  MapPin,
  AlertCircle,
  HelpCircle,
  Zap,
  Info
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getFarmerCrops } from '../../services/farmerService';

export const FarmerMarketInsights = () => {
  const { mandiPrices } = useApp();
  const [farmerCommodities, setFarmerCommodities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFarmerCommodities = async () => {
      try {
        setLoading(true);
        const res = await getFarmerCrops();
        if (res.success && res.data) {
          // Extract unique commodities and expected prices
          const commoditiesMap = {};
          res.data.forEach(crop => {
            const key = crop.commodity.toLowerCase();
            if (!commoditiesMap[key]) {
              commoditiesMap[key] = {
                name: crop.commodity,
                expectedPrice: crop.expectedPrice,
                variety: crop.variety
              };
            }
          });
          setFarmerCommodities(Object.values(commoditiesMap));
        }
      } catch (err) {
        console.warn('Could not load crops, fallback to mock commodities for insights:', err.message);
        setFarmerCommodities([
          { name: 'Onion', expectedPrice: 2400, variety: 'Lasalgaon Red' }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchFarmerCommodities();
  }, []);

  // Compute insight details using live MandiPrices in AppContext
  const getInsightsForCommodity = (commodityInfo) => {
    const commName = commodityInfo.name.toLowerCase();

    // Filter mandi prices that match this commodity
    const matches = mandiPrices.filter(p => p.commodity.toLowerCase() === commName);

    if (matches.length === 0) {
      return null;
    }

    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let totalModal = 0;
    let bestMarket = null;
    let bestPrice = -Infinity;

    matches.forEach(p => {
      const modal = p.modal_price || 0;
      const min = p.min_price || 0;
      const max = p.max_price || 0;

      if (min < minPrice && min > 0) minPrice = min;
      if (max > maxPrice) maxPrice = max;
      totalModal += modal;

      if (modal > bestPrice) {
        bestPrice = modal;
        bestMarket = p;
      }
    });

    const averageModal = Math.round(totalModal / matches.length);
    const diff = averageModal - commodityInfo.expectedPrice;
    const diffPct = Math.round((diff / commodityInfo.expectedPrice) * 100);

    let opportunity = '';
    let trend = 'stable';

    if (diff > 0) {
      opportunity = `Market average is higher by ₹${diff}/Qtl (${diffPct}%). Consider raising your asking price or selling immediately!`;
      trend = 'up';
    } else if (diff < 0) {
      opportunity = `Your expected price is ₹${Math.abs(diff)}/Qtl higher than market average. Consider negotiating or matching the modal price for faster sales.`;
      trend = 'down';
    } else {
      opportunity = `Your price is perfectly aligned with the market average.`;
    }

    return {
      minPrice: minPrice === Infinity ? 0 : minPrice,
      maxPrice: maxPrice === -Infinity ? 0 : maxPrice,
      averageModal,
      bestMarketName: bestMarket ? `${bestMarket.market} (${bestMarket.state})` : 'N/A',
      bestPrice: bestPrice === -Infinity ? 0 : bestPrice,
      opportunity,
      trend,
      diffPct,
      matchCount: matches.length
    };
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-gray-800">
        <h2 className="text-xl font-bold text-white font-tech flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#00FF88]" />
          Market Price Insights
        </h2>
        <p className="text-xs text-gray-400">
          Real-time price comparisons between your expected rates and live mandi prices.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-[#00FF88] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : farmerCommodities.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-800 rounded-2xl">
          <TrendingUp className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-semibold">Post some crop listings to see market insights.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {farmerCommodities.map((comm, idx) => {
            const insights = getInsightsForCommodity(comm);

            return (
              <div
                key={idx}
                className="glass-panel p-6 rounded-2xl border border-gray-800 hover:border-cyan-500/20 transition-all space-y-4"
              >
                {/* Header */}
                <div className="flex justify-between items-start flex-wrap gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-white font-tech">
                      {comm.name} ({comm.variety || 'Local'})
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Your Expected Price: <span className="font-bold text-white">₹{comm.expectedPrice}/Qtl</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 block uppercase font-semibold">Live Mandis Scanned</span>
                    <span className="text-xs font-bold text-cyan-400">{insights?.matchCount || 0} Mandis found</span>
                  </div>
                </div>

                {insights ? (
                  <>
                    {/* Insights Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gray-900/40 p-4 rounded-xl border border-gray-800">
                      <div>
                        <span className="text-[10px] text-gray-400 block uppercase">Min price</span>
                        <span className="text-sm font-extrabold text-white font-mono">₹{insights.minPrice}/Qtl</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block uppercase">Max price</span>
                        <span className="text-sm font-extrabold text-white font-mono">₹{insights.maxPrice}/Qtl</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block uppercase">Modal Average</span>
                        <span className="text-sm font-extrabold text-[#00FF88] font-mono">₹{insights.averageModal}/Qtl</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block uppercase">Best Market Price</span>
                        <span className="text-sm font-extrabold text-cyan-400 font-mono">₹{insights.bestPrice}/Qtl</span>
                      </div>
                    </div>

                    {/* Selling Opportunity Alert */}
                    <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                      insights.trend === 'up'
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                        : insights.trend === 'down'
                        ? 'bg-amber-950/20 border-amber-500/30 text-amber-300'
                        : 'bg-cyan-950/20 border-cyan-500/30 text-cyan-300'
                    }`}>
                      <Zap className="w-5 h-5 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <span className="text-xs font-extrabold uppercase tracking-wide block">Selling Opportunity Analysis</span>
                        <p className="text-xs leading-relaxed">{insights.opportunity}</p>
                        {insights.bestMarketName && (
                          <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                            <MapPin className="w-3 h-3 text-cyan-400" />
                            Best Market choice: <span className="font-semibold text-white">{insights.bestMarketName}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex items-center gap-2 text-xs text-gray-400">
                    <Info className="w-4 h-4 text-cyan-400" />
                    <span>No live mandi prices found for {comm.name} to perform comparison. Try changing search query in Explorer tab to fetch live data.</span>
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
