import React, { useState, useRef } from 'react';
import {
  ScanLine,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ShieldAlert,
  RefreshCw,
  Image as ImageIcon,
  Leaf,
  Info,
  PhoneCall,
  XCircle,
  HelpCircle,
  Activity,
  Check
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { detectCropDisease } from '../services/aiService';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const AIDiseaseScanner = () => {
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [cropHint, setCropHint] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [scanPhase, setScanPhase] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleFileSelection = (file) => {
    setError('');
    setResult(null);

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please upload a valid image file (JPG, PNG, or WEBP).');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('The selected image exceeds 5 MB. Please upload a smaller image.');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const handleClearImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
    setResult(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select or upload a crop leaf image first.');
      return;
    }

    setIsScanning(true);
    setError('');
    setResult(null);
    setScanPhase('Uploading image to AgriPulse Cloud...');

    const phaseTimer = setTimeout(() => {
      setScanPhase('Gemini Vision AI analyzing leaf pathology & patterns...');
    }, 1500);

    try {
      const data = await detectCropDisease(selectedFile, cropHint);
      setResult(data);
    } catch (err) {
      console.error('AI Disease detection failed:', err);
      setError(
        err.message || 'Could not complete AI leaf disease analysis. Please try again.'
      );
    } finally {
      clearTimeout(phaseTimer);
      setIsScanning(false);
      setScanPhase('');
    }
  };

  // Severity style helper
  const getSeverityBadge = (severity = '', isHealthy = false) => {
    if (isHealthy) {
      return {
        bg: 'bg-emerald-500/20 text-[#00FF88] border-emerald-500/40',
        label: 'Healthy Foliage',
      };
    }
    const s = severity.toLowerCase();
    if (s.includes('severe') || s.includes('critical') || s.includes('high')) {
      return {
        bg: 'bg-red-500/20 text-red-400 border-red-500/40',
        label: severity,
      };
    }
    if (s.includes('moderate') || s.includes('medium')) {
      return {
        bg: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
        label: severity,
      };
    }
    return {
      bg: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
      label: severity || 'Mild (Monitor)',
    };
  };

  return (
    <div className="space-y-8 animate-fadeIn">

      {/* Scanner Header */}
      <div className="glass-panel rounded-2xl p-6 border border-cyan-500/20 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white font-tech flex items-center gap-2">
              <ScanLine className="w-6 h-6 text-[#00FF88]" />
              AI Leaf Disease Diagnostic Scanner
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Upload a clear photo of an infected leaf or crop produce for real-time multimodal visual diagnosis, pathogen detection, and agricultural treatment recommendations powered by Gemini Vision AI.
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-bold self-start sm:self-auto">
            <Sparkles className="w-3.5 h-3.5 text-[#00FF88]" />
            <span>Gemini Vision Neural Core</span>
          </div>
        </div>
      </div>

      {/* Main Diagnostic Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Upload & Controls Column */}
        <div className="lg:col-span-5 space-y-4">

          <div className="glass-panel rounded-3xl p-6 border border-cyan-500/20 space-y-4">

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#00FF88]" />
                Select Crop Photo
              </h3>
              {selectedFile && (
                <button
                  onClick={handleClearImage}
                  disabled={isScanning}
                  className="text-xs text-gray-400 hover:text-red-400 transition-colors flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Dropzone & Preview Box */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !imagePreview && fileInputRef.current?.click()}
              className={`relative h-64 w-full rounded-2xl bg-gray-950 border-2 overflow-hidden flex flex-col items-center justify-center transition-all ${
                isDragging
                  ? 'border-[#00FF88] bg-emerald-950/20 scale-[0.99]'
                  : imagePreview
                  ? 'border-cyan-500/40'
                  : 'border-dashed border-gray-800 hover:border-cyan-500/50 hover:bg-gray-900/40 cursor-pointer'
              }`}
            >
              {isScanning ? (
                <div className="flex flex-col items-center space-y-4 text-cyan-400 p-6 text-center">
                  <div className="relative">
                    <RefreshCw className="w-10 h-10 animate-spin text-[#00FF88]" />
                    <Activity className="w-5 h-5 absolute inset-0 m-auto text-cyan-300 animate-pulse" />
                  </div>
                  <div>
                    <span className="text-xs font-mono font-bold text-[#00FF88] animate-pulse block">
                      {scanPhase || 'Analyzing Image...'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      Examining leaf veins, chlorosis patterns, and lesion margins
                    </span>
                  </div>
                </div>
              ) : imagePreview ? (
                <>
                  <img
                    src={imagePreview}
                    alt="Selected leaf for diagnosis"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-mono font-bold text-white bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-gray-700">
                    <span className="truncate max-w-[180px] text-gray-200">
                      {selectedFile?.name || 'Selected Image'}
                    </span>
                    <span className="text-[#00FF88] text-[10px]">
                      {(selectedFile?.size / 1024).toFixed(0)} KB
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-950/50 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto">
                    <UploadCloud className="w-6 h-6 text-[#00FF88]" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-200">
                      Drag and drop leaf photo here, or <span className="text-[#00FF88]">browse</span>
                    </p>
                    <p className="text-[10px] text-gray-500 mt-1">
                      JPG, PNG, or WEBP (Max 5 MB)
                    </p>
                  </div>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleInputChange}
              className="hidden"
            />

            {/* Optional Crop Hint */}
            <div>
              <label className="block text-[11px] font-bold text-gray-300 uppercase mb-1">
                Crop Name / Variety <span className="text-gray-500 normal-case font-normal">(Optional Hint)</span>
              </label>
              <input
                type="text"
                value={cropHint}
                onChange={(e) => setCropHint(e.target.value)}
                placeholder="e.g. Tomato, Cotton, Wheat, Onion, Rice"
                disabled={isScanning}
                className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-800 text-xs text-white focus:border-cyan-400 focus:outline-none placeholder-gray-600 disabled:opacity-50"
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 space-y-2">
                <div className="flex items-center gap-2 text-red-400 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>Analysis Failed</span>
                </div>
                <p className="text-xs text-gray-300">{error}</p>
                <button
                  onClick={handleAnalyze}
                  className="mt-1 px-3 py-1 rounded-lg bg-red-900/40 hover:bg-red-900/60 border border-red-500/40 text-red-200 text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <RefreshCw className="w-3 h-3" /> Retry Diagnosis
                </button>
              </div>
            )}

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={isScanning || !selectedFile}
              className={`w-full py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-lg ${
                isScanning || !selectedFile
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
                  : 'bg-[#00FF88] text-black shadow-[0_0_20px_rgba(0,255,136,0.35)] hover:brightness-110 active:scale-[0.99]'
              }`}
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Diagnosing with Gemini Vision...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Run AI Disease Diagnosis 🔍</span>
                </>
              )}
            </button>

            {/* Quick Tips */}
            <div className="p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 space-y-1.5 text-[11px] text-gray-400">
              <span className="text-[10px] font-bold text-gray-300 uppercase flex items-center gap-1">
                <Info className="w-3 h-3 text-cyan-400" /> Tips for High Accuracy:
              </span>
              <ul className="list-disc list-inside space-y-0.5 text-gray-400 pl-1">
                <li>Capture the leaf in clear daylight or good lighting.</li>
                <li>Center the affected lesions, spots, or discoloration.</li>
                <li>Avoid blurry or heavily shadowed photos.</li>
              </ul>
            </div>

          </div>

        </div>

        {/* AI Diagnostics Verdict Column */}
        <div className="lg:col-span-7">

          {result ? (
            <div className="glass-panel glass-card-glow-cyan rounded-3xl p-6 border border-cyan-500/30 space-y-5 animate-fadeIn">

              {/* Verdict Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-800 gap-3">
                <div className="flex items-center space-x-2.5">
                  <div className={`p-2 rounded-xl border ${result.isHealthy ? 'bg-emerald-500/20 text-[#00FF88] border-emerald-500/40' : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'}`}>
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white font-tech">AI Diagnostic Verdict</h3>
                    <p className="text-[11px] text-gray-400">
                      Identified Crop: <span className="text-cyan-300 font-bold">{result.crop}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Severity Badge */}
                  {result.isPlantOrCrop && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getSeverityBadge(result.severity, result.isHealthy).bg}`}>
                      {getSeverityBadge(result.severity, result.isHealthy).label}
                    </span>
                  )}
                  {/* Confidence Badge */}
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#00FF88] text-black font-mono shadow-[0_0_10px_rgba(0,255,136,0.3)]">
                    {result.confidenceScore} Confidence
                  </span>
                </div>
              </div>

              {/* Disease Name or Health Status */}
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                  {result.isHealthy ? 'Plant Health Status' : 'Identified Pathogen / Disease'}
                </span>
                <h3 className={`text-2xl font-extrabold font-tech mt-0.5 ${result.isHealthy ? 'text-[#00FF88]' : 'text-cyan-300'}`}>
                  {result.diseaseName}
                </h3>
                {result.explanation && (
                  <p className="text-xs text-gray-300 mt-2 leading-relaxed bg-gray-900/60 p-3 rounded-xl border border-gray-800">
                    {result.explanation}
                  </p>
                )}
              </div>

              {/* Observed Symptoms */}
              {result.visibleSymptoms && result.visibleSymptoms.length > 0 && (
                <div className="p-4 rounded-2xl bg-gray-900/80 border border-gray-800 space-y-2">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" /> Observed Leaf Symptoms
                  </span>
                  <ul className="space-y-1 text-xs text-gray-200">
                    {result.visibleSymptoms.map((sym, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-cyan-400 mt-0.5">•</span>
                        <span>{sym}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Treatment Prescriptions (Organic & Chemical) */}
              {result.remedies && (
                <div className="space-y-3">

                  {/* Organic Bio-Remedy */}
                  {result.remedies.organic && (
                    <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-1.5">
                      <span className="text-[10px] text-[#00FF88] uppercase font-bold tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#00FF88]" /> Organic / Bio-Control Treatment
                      </span>
                      <p className="text-xs text-gray-100 font-medium leading-relaxed">
                        {result.remedies.organic}
                      </p>
                    </div>
                  )}

                  {/* Chemical Treatment */}
                  {result.remedies.chemical && !result.isHealthy && (
                    <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 space-y-1.5">
                      <span className="text-[10px] text-amber-300 uppercase font-bold tracking-wider flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-amber-400" /> Chemical Fungicide / Pesticide Prescription
                      </span>
                      <p className="text-xs text-gray-100 font-medium leading-relaxed">
                        {result.remedies.chemical}
                      </p>
                    </div>
                  )}

                </div>
              )}

              {/* Preventive Agronomic Measures */}
              {result.preventiveMeasures && result.preventiveMeasures.length > 0 && (
                <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/30 space-y-2">
                  <span className="text-[10px] text-cyan-300 uppercase font-bold tracking-wider flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5 text-[#00FF88]" /> Preventive Agronomic Practices
                  </span>
                  <ul className="space-y-1 text-xs text-gray-200">
                    {result.preventiveMeasures.map((prev, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#00FF88] flex-shrink-0 mt-0.5" />
                        <span>{prev}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Safety & Expert Advisory Disclaimer */}
              <div className="p-4 rounded-2xl bg-yellow-950/30 border border-yellow-500/30 space-y-2">
                <div className="flex items-center gap-2 text-yellow-400">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Agricultural Advisory Disclaimer
                  </span>
                </div>
                <p className="text-[11px] text-gray-300 leading-relaxed">
                  {result.disclaimer || 'This diagnosis is an AI-assisted indication based on image patterns. Always verify with an agricultural expert before taking extensive crop measures.'}
                </p>
                <div className="pt-1 flex items-center justify-between text-[11px] text-gray-400 border-t border-yellow-500/20">
                  <span className="flex items-center gap-1">
                    <PhoneCall className="w-3 h-3 text-[#00FF88]" /> Kisan Call Center Helpline:
                  </span>
                  <a
                    href="tel:18001801551"
                    className="font-mono font-bold text-cyan-300 hover:underline"
                  >
                    {result.expertHelpline || '1800-180-1551 (Toll Free)'}
                  </a>
                </div>
              </div>

            </div>
          ) : (
            /* Empty placeholder awaiting scan */
            <div className="glass-panel rounded-3xl p-8 border border-gray-800 text-center flex flex-col items-center justify-center min-h-[420px] space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <ScanLine className="w-8 h-8 text-[#00FF88]" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h3 className="text-lg font-bold text-white font-tech">
                  Ready for Crop Diagnosis
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Upload a photo of your crop leaf on the left and click "Run AI Disease Diagnosis" to receive immediate pathogen identification, severity score, and treatment recommendations from Gemini Vision AI.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {['Early Blight', 'Powdery Mildew', 'Rust', 'Yellow Mosaic', 'Leaf Curl', 'Blast'].map((d, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-gray-900 border border-gray-800 text-[10px] font-mono text-gray-400"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
