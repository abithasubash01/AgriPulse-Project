import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Check,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  AlertCircle,
  Briefcase
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getFarmerEnquiries, respondToEnquiry } from '../../services/farmerService';
import { ChatButton } from '../chat/ChatButton';

export const FarmerEnquiries = ({ fetchStats }) => {
  const { showToast } = useApp();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState({}); // enquiryId -> message list

  const fetchReceivedEnquiries = async () => {
    try {
      setLoading(true);
      const res = await getFarmerEnquiries();
      if (res.success && res.data) {
        setEnquiries(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch enquiries, using mock data:', err.message);
      setEnquiries([
        {
          id: 'enq-mock-1',
          buyerId: 'buyer-1',
          listingId: 'mock-1',
          message: 'Interested in buying the whole lot. Can you deliver to Vashi?',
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
            quantity: 150,
            unit: 'quintal',
            expectedPrice: 2400
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceivedEnquiries();
  }, []);

  const handleStatusChange = async (id, status) => {
    try {
      await respondToEnquiry(id, status);
      showToast(`Enquiry ${status} successfully`);
      fetchReceivedEnquiries();
      fetchStats();
      if (selectedEnquiry && selectedEnquiry.id === id) {
        setSelectedEnquiry(prev => ({ ...prev, status }));
      }
    } catch (err) {
      showToast(err.message || 'Operation failed');
    }
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const enqId = selectedEnquiry.id;
    const newMessage = { sender: 'me', text: chatMessage, time: 'Just now' };

    setChatHistory(prev => ({
      ...prev,
      [enqId]: [...(prev[enqId] || []), newMessage]
    }));

    setChatMessage('');
    showToast('Reply sent successfully!');
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-gray-800">
        <h2 className="text-xl font-bold text-white font-tech flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#00FF88]" />
          Buyer Enquiries
        </h2>
        <p className="text-xs text-gray-400">
          Respond to purchase enquiries and chat with buyers.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-[#00FF88] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : enquiries.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-800 rounded-2xl">
          <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-semibold">No buyer enquiries received yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {enquiries.map((enq) => (
            <div
              key={enq.id}
              className="glass-panel p-5 rounded-2xl border border-gray-800 hover:border-cyan-500/30 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white bg-gray-900 border border-gray-800 px-2.5 py-1 rounded-lg flex items-center gap-1">
                    <User className="w-3 h-3 text-cyan-400" />
                    {enq.buyer?.name || 'Buyer'}
                  </span>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {enq.createdAt?.split('T')[0]}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${
                    enq.status === 'accepted' || enq.status === 'Approved'
                      ? 'bg-emerald-500/20 text-[#00FF88] border-emerald-500/40'
                      : enq.status === 'rejected' || enq.status === 'Cancelled'
                      ? 'bg-red-500/20 text-red-400 border-red-500/40'
                      : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  }`}>
                    {enq.status}
                  </span>
                </div>
                <div className="text-sm font-bold text-white">
                  Requested: {enq.listing?.cropName} ({enq.listing?.variety || 'Local'}) - {enq.listing?.quantity} {enq.listing?.unit || 'Qtl'}
                </div>
                <p className="text-xs text-gray-300 italic bg-gray-900/40 p-2.5 rounded-xl border border-gray-800/60">
                  "{enq.message}"
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto justify-end">
                <ChatButton
                  contact={{
                    id: enq.buyerId || enq.buyer?.id,
                    name: enq.buyer?.name || 'Buyer',
                    role: 'buyer',
                    crop: enq.listing?.cropName,
                    phone: enq.buyer?.phone,
                  }}
                  label="Live Chat"
                />
                <button
                  onClick={() => setSelectedEnquiry(enq)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-900/60 transition-all flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Details
                </button>
                {enq.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(enq.id, 'accepted')}
                      className="p-2 rounded-xl bg-emerald-950 text-[#00FF88] border border-emerald-500/30 hover:bg-emerald-900 transition-all"
                      title="Accept Enquiry"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleStatusChange(enq.id, 'rejected')}
                      className="p-2 rounded-xl bg-red-950 text-red-400 border border-red-500/30 hover:bg-red-900 transition-all"
                      title="Reject Enquiry"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details & Chat Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="glass-panel w-full max-w-2xl rounded-3xl border border-cyan-500/30 bg-[#0B0F19]/95 overflow-hidden shadow-[0_0_50px_rgba(0,255,136,0.2)] flex flex-col max-h-[85vh]">

            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <div className="flex items-center space-x-2">
                <User className="w-5 h-5 text-[#00FF88]" />
                <h3 className="text-base font-extrabold text-white font-tech">Buyer Information</h3>
              </div>
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">

              {/* Buyer Bio Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-900/50 p-4 rounded-2xl border border-gray-800">
                <div className="space-y-1">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">Name</span>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    {selectedEnquiry.buyer?.name}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">Phone Number</span>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-[#00FF88]" />
                    {selectedEnquiry.buyer?.phone}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">Email</span>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-purple-400" />
                    {selectedEnquiry.buyer?.email || 'N/A'}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">Location</span>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-red-400" />
                    {selectedEnquiry.buyer?.district}, {selectedEnquiry.buyer?.state}
                  </div>
                </div>
              </div>

              {/* Requirement details */}
              <div className="space-y-2 border-l-2 border-cyan-500 pl-4 py-1">
                <div className="text-xs text-gray-400">Enquiry Request:</div>
                <div className="text-sm font-bold text-white">
                  {selectedEnquiry.listing?.cropName} ({selectedEnquiry.listing?.variety || 'Local'})
                </div>
                <div className="text-xs text-gray-300">
                  Requested Quantity: <span className="font-bold text-white">{selectedEnquiry.listing?.quantity} {selectedEnquiry.listing?.unit || 'Qtl'}</span> @ Expected Price: <span className="font-bold text-[#00FF88]">₹{selectedEnquiry.listing?.expectedPrice}/Qtl</span>
                </div>
              </div>

              {/* Chat section */}
              <div className="border-t border-gray-800 pt-4 space-y-4">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Chat History</h4>

                <div className="space-y-3 max-h-40 overflow-y-auto bg-gray-900/60 p-4 rounded-2xl border border-gray-800">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-gray-400 font-semibold">{selectedEnquiry.buyer?.name}:</span>
                    <div className="bg-gray-800 text-gray-200 text-xs px-3.5 py-2.5 rounded-2xl rounded-tl-none self-start max-w-xs">
                      {selectedEnquiry.message}
                    </div>
                  </div>

                  {(chatHistory[selectedEnquiry.id] || []).map((msg, idx) => (
                    <div key={idx} className="flex flex-col gap-1 items-end">
                      <span className="text-[10px] text-gray-400 font-semibold">You:</span>
                      <div className="bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs px-3.5 py-2.5 rounded-2xl rounded-tr-none self-end max-w-xs">
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex gap-2">
                  <input
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Type your response..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#00FF88] text-black shadow-[0_0_10px_rgba(0,255,136,0.3)] hover:brightness-110"
                  >
                    Send
                  </button>
                </form>
              </div>

            </div>

            {/* Actions footer */}
            <div className="p-4 bg-gray-900 border-t border-gray-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 block uppercase font-semibold">Current Status</span>
                <span className={`text-xs font-bold capitalize ${
                  selectedEnquiry.status === 'accepted' ? 'text-[#00FF88]' : selectedEnquiry.status === 'rejected' ? 'text-red-400' : 'text-amber-400'
                }`}>{selectedEnquiry.status}</span>
              </div>

              <div className="flex items-center gap-2">
                <ChatButton
                  contact={{
                    id: selectedEnquiry.buyerId || selectedEnquiry.buyer?.id,
                    name: selectedEnquiry.buyer?.name || 'Buyer',
                    role: 'buyer',
                    crop: selectedEnquiry.listing?.cropName,
                    phone: selectedEnquiry.buyer?.phone,
                  }}
                  label="Open Live Chat Drawer"
                />
                {selectedEnquiry.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(selectedEnquiry.id, 'accepted')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-950 text-[#00FF88] border border-emerald-500/40 hover:bg-emerald-900 transition-all flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Accept Request
                    </button>
                    <button
                      onClick={() => handleStatusChange(selectedEnquiry.id, 'rejected')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-red-950 text-red-400 border border-red-500/40 hover:bg-red-900 transition-all flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject Request
                    </button>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};
