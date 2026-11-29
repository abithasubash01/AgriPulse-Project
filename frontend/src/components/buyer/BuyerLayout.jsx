import React from 'react';
import {
  LayoutDashboard,
  Search,
  PlusCircle,
  ListChecks,
  SendHorizonal,
  ShoppingBag,
  Bell,
  UserCircle
} from 'lucide-react';
import { useBuyer, BUYER_VIEWS } from '../../context/BuyerContext';

export const BuyerLayout = ({ children }) => {
  const { buyerView, navigate, unreadCount } = useBuyer();

  const buyerNavItems = [
    { id: BUYER_VIEWS.HOME, label: 'Dashboard', icon: LayoutDashboard },
    { id: BUYER_VIEWS.FIND_FARMERS, label: 'Crop Marketplace', icon: Search },
    { id: BUYER_VIEWS.CREATE_REQUIREMENT, label: 'New Requirement', icon: PlusCircle },
    { id: BUYER_VIEWS.MY_REQUIREMENTS, label: 'My Requirements', icon: ListChecks },
    { id: BUYER_VIEWS.PURCHASE_REQUESTS, label: 'Enquiries Sent', icon: SendHorizonal },
    { id: BUYER_VIEWS.ORDERS, label: 'Orders & Transactions', icon: ShoppingBag },
    { id: BUYER_VIEWS.NOTIFICATIONS, label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: BUYER_VIEWS.PROFILE, label: 'Profile', icon: UserCircle },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap gap-2 pb-1 border-b border-gray-800">
        {buyerNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = buyerView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center space-x-2 border ${
                isActive
                  ? 'bg-[#00FF88]/10 text-[#00FF88] border-[#00FF88]/40 shadow-[0_0_12px_rgba(0,255,136,0.15)]'
                  : 'text-gray-400 border-transparent hover:text-white hover:bg-gray-800/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#00FF88] text-black">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* View Content */}
      <div className="min-h-[500px]">
        {children}
      </div>
    </div>
  );
};
