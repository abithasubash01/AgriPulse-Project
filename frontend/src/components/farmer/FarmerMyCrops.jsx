import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Package,
  Trash2,
  Edit,
  X,
  TrendingUp,
  MapPin,
  AlertCircle,
  FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useApp } from '../../context/AppContext';
import {
  getFarmerCrops,
  createCropListing,
  updateCropListing,
  deleteCropListing
} from '../../services/farmerService';
import { COMMODITIES_LIST } from '../../data/mockMandiData';
import confetti from 'canvas-confetti';

export const FarmerMyCrops = ({ fetchStats }) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useApp();
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);   // File objects chosen by user
  const [imageError, setImageError] = useState('');   // client-side validation message

  const [formData, setFormData] = useState({
    cropName: "Onion",
    commodity: "Onion",
    variety: "Red Grade A",
    quantity: 100,
    unit: "quintal",
    expectedPrice: 2400,
    qualityGrade: "Premium",
    district: user?.district || "Nashik",
    state: user?.state || "Maharashtra",
    description: "",
    photos: []
  });

  const fetchCrops = async () => {
    try {
      setLoading(true);
      const res = await getFarmerCrops();
      if (res.success && res.data) {
        setCrops(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch crops from backend, falling back to local crops:', err.message);
      // Fallback local crops
      setCrops([
        {
          id: 'mock-1',
          cropName: 'Onion',
          commodity: 'Onion',
          variety: 'Lasalgaon Red',
          quantity: 150,
          unit: 'quintal',
          expectedPrice: 2400,
          qualityGrade: 'Premium',
          availabilityStatus: 'available',
          district: 'Nashik',
          state: 'Maharashtra',
          createdAt: new Date().toISOString(),
          description: 'High quality sundried onions.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCrops();
  }, []);

  const handleOpenAdd = () => {
    setEditingCrop(null);
    setImageFiles([]);
    setImageError('');
    setFormData({
      cropName: "Onion",
      commodity: "Onion",
      variety: "Red Grade A",
      quantity: 100,
      unit: "quintal",
      expectedPrice: 2400,
      qualityGrade: "Premium",
      district: user?.district || "Nashik",
      state: user?.state || "Maharashtra",
      description: "",
      photos: []
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (crop) => {
    setEditingCrop(crop);
    setImageFiles([]);
    setImageError('');
    setFormData({
      cropName: crop.cropName,
      commodity: crop.commodity,
      variety: crop.variety || "",
      quantity: crop.quantity,
      unit: crop.unit || "quintal",
      expectedPrice: crop.expectedPrice,
      qualityGrade: crop.qualityGrade || "Premium",
      district: crop.district || user?.district || "Nashik",
      state: crop.state || user?.state || "Maharashtra",
      description: crop.description || "",
      photos: crop.images || []
    });
    setIsAddModalOpen(true);
  };

  // Client-side image validation (mirrors backend: jpg/png/webp, 5 MB max)
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE_BYTES = 5 * 1024 * 1024;

  const handleImageChange = (e) => {
    setImageError('');
    const selected = Array.from(e.target.files || []);

    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setImageError(`"${file.name}" is not a supported format. Use JPG, PNG, or WEBP.`);
        e.target.value = '';
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setImageError(`"${file.name}" exceeds 5 MB. Please choose a smaller image.`);
        e.target.value = '';
        return;
      }
    }

    setImageFiles(selected.slice(0, 5));  // cap at 5 (backend limit)
  };

  const removeImageFile = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (imageError) return;   // don't submit if client-side validation failed
    try {
      if (editingCrop) {
        await updateCropListing(editingCrop.id, {
          ...formData,
          quantity: parseFloat(formData.quantity),
          expectedPrice: parseFloat(formData.expectedPrice)
        }, imageFiles);
        showToast('✨ Crop listing updated successfully!');
      } else {
        await createCropListing({
          ...formData,
          quantity: parseFloat(formData.quantity),
          expectedPrice: parseFloat(formData.expectedPrice)
        }, imageFiles);
        showToast('✨ Produce listing published successfully!');
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 }
        });
      }
      setIsAddModalOpen(false);
      setImageFiles([]);
      fetchCrops();
      fetchStats();
    } catch (err) {
      showToast(err.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      await deleteCropListing(id);
      showToast('Crop listing deleted');
      fetchCrops();
      fetchStats();
    } catch (err) {
      showToast(err.message || 'Deletion failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-4 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white font-tech flex items-center gap-2">
            <Package className="w-5 h-5 text-[#00FF88]" />
            My Crop Listings
          </h2>
          <p className="text-xs text-gray-400">
            Publish and manage the crops available at your farm.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#00FF88] text-black shadow-[0_0_15px_rgba(0,255,136,0.3)] hover:brightness-110 transition-all flex items-center gap-1.5"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Crop Listing</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-[#00FF88] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : crops.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-800 rounded-2xl">
          <Package className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-semibold">No active produce listings yet.</p>
          <button
            onClick={handleOpenAdd}
            className="mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-[#00FF88] text-black"
          >
            Add First Crop Listing
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((crop) => (
            <div
              key={crop.id}
              className="glass-panel rounded-2xl overflow-hidden border border-gray-800 hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between"
            >
              {/* Image header */}
              <div className="relative h-40 w-full bg-gray-900">
                <img
                  src={crop.images?.[0] || crop.photos?.[0] || "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=600"}
                  alt={crop.commodity}
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-transparent to-transparent" />

                <div className="absolute top-3 right-3 flex gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md border ${
                    crop.availabilityStatus === 'available' || crop.status === 'Active'
                      ? 'bg-emerald-500/20 text-[#00FF88] border-emerald-500/40 shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                      : 'bg-gray-800/85 text-gray-400 border-gray-700'
                  }`}>
                    {crop.availabilityStatus || crop.status}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-cyan-400 bg-black/60 px-2 py-0.5 rounded border border-cyan-500/30">
                    {crop.qualityGrade || 'Premium'}
                  </span>
                  <h3 className="text-lg font-extrabold text-white font-tech mt-1 truncate">
                    {crop.commodity} ({crop.variety || 'Local'})
                  </h3>
                </div>
              </div>

              {/* Specs */}
              <div className="p-4 space-y-3">
                <div className="flex justify-between items-center bg-gray-900/60 p-2.5 rounded-xl border border-gray-800/80">
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase font-semibold">Quantity</span>
                    <p className="text-sm font-extrabold text-white">{crop.quantity} {crop.unit || 'quintals'}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-gray-400 uppercase font-semibold">Expected Price</span>
                    <p className="text-sm font-extrabold text-[#00FF88]">₹{crop.expectedPrice || crop.askingPrice} <span className="text-[9px] text-gray-400">/Qtl</span></p>
                  </div>
                </div>

                <div className="text-xs text-gray-300 space-y-1">
                  <div className="flex items-center text-gray-400 gap-1">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="truncate">{crop.district || 'District'}, {crop.state || 'State'}</span>
                  </div>
                  {crop.description && (
                    <p className="text-gray-400 italic text-[11px] line-clamp-2">
                      "{crop.description}"
                    </p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="p-3 bg-gray-900/80 border-t border-gray-800/80 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenEdit(crop)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-900 flex items-center gap-1 transition-all"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(crop.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-950/40 text-red-400 border border-red-500/30 hover:bg-red-900/40 flex items-center gap-1 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Crop Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="glass-panel w-full max-w-xl rounded-3xl border border-cyan-500/30 p-6 space-y-5 bg-[#0B0F19]/95 max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(0,255,136,0.2)]">

            <div className="flex items-center justify-between pb-4 border-b border-gray-800">
              <div className="flex items-center space-x-2">
                <PlusCircle className="w-5 h-5 text-[#00FF88]" />
                <h3 className="text-lg font-extrabold text-white font-tech">
                  {editingCrop ? 'Edit Crop Listing' : 'Post New Produce Listing'}
                </h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Crop Name */}
                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Crop / Commodity</label>
                  <select
                    value={formData.commodity}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, commodity: val, cropName: val });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  >
                    {COMMODITIES_LIST.map(c => (
                      <option key={c.id} value={c.name.split(' ')[0]}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Variety */}
                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Variety</label>
                  <input
                    type="text"
                    value={formData.variety}
                    onChange={(e) => setFormData({ ...formData, variety: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    placeholder="e.g. Red Onion / Sharbati"
                    required
                  />
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Quantity</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="w-2/3 px-3 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      required
                    />
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-1/3 px-2 py-2 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="quintal">Quintal</option>
                      <option value="kg">kg</option>
                      <option value="ton">Ton</option>
                      <option value="bag">Bag</option>
                    </select>
                  </div>
                </div>

                {/* Asking Price */}
                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Expected Price (₹/Qtl)</label>
                  <input
                    type="number"
                    value={formData.expectedPrice}
                    onChange={(e) => setFormData({ ...formData, expectedPrice: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    required
                  />
                </div>

              </div>

              {/* Quality & State */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Quality Grade</label>
                  <select
                    value={formData.qualityGrade}
                    onChange={(e) => setFormData({ ...formData, qualityGrade: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="Premium">Premium Export</option>
                    <option value="A">Grade A Standard</option>
                    <option value="B">Grade B Medium</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">District</label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Crop Photo Upload */}
              <div>
                <label className="block text-xs font-bold text-gray-300 uppercase mb-1">
                  Crop Photos <span className="text-gray-500 normal-case font-normal">(JPG / PNG / WEBP · max 5 MB each · up to 5)</span>
                </label>

                <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl
                                  bg-gray-900 border-2 border-dashed border-gray-700
                                  hover:border-cyan-500/60 hover:bg-gray-800/60
                                  text-xs text-gray-400 cursor-pointer transition-all">
                  <span>📷</span>
                  <span>{imageFiles.length > 0 ? `${imageFiles.length} file(s) selected` : 'Click to choose crop images'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                {/* Client-side validation error */}
                {imageError && (
                  <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {imageError}
                  </p>
                )}

                {/* Preview thumbnails */}
                {imageFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {imageFiles.map((file, idx) => (
                      <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-700 group">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`preview-${idx}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImageFile(idx)}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100
                                     flex items-center justify-center text-white text-lg transition-opacity"
                          title="Remove"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Show existing images when editing */}
                {editingCrop && formData.photos?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-[10px] text-gray-500 mb-1">Existing images (new uploads will be added):</p>
                    <div className="flex flex-wrap gap-2">
                      {formData.photos.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt={`existing-${idx}`}
                          className="w-16 h-16 rounded-xl object-cover border border-gray-700 opacity-60"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Description / Notes</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Moisture levels below 12%, organic produce, stored in dry warehouse."
                  className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-800 text-gray-300 hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-extrabold bg-[#00FF88] text-black shadow-[0_0_15px_rgba(0,255,136,0.4)] hover:brightness-110"
                >
                  {editingCrop ? 'Update' : 'Publish Listing 🚀'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};
