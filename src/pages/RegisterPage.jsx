import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { PADDY_VARIETIES, CROP_GROWTH_STAGES } from '../data/mockData';
import { 
  Sprout, 
  User, 
  Wheat, 
  MapPin, 
  ArrowRight, 
  ArrowLeft,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2
} from 'lucide-react';

export default function RegisterPage() {
  const { registerFarmer } = useApp();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    farmerName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    farmName: '',
    cropType: PADDY_VARIETIES[0],
    cropStage: 'Vegetative Stage',
    fieldSizeAcres: '5.5',
    address: 'Karimnagar District, Telangana',
    pincode: '505001'
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = (formData.email || '').trim().toLowerCase();
    const cleanName = (formData.farmerName || '').trim();
    const cleanFarm = (formData.farmName || '').trim();

    if (!cleanName || !cleanEmail || !cleanFarm) {
      setError('Please fill in all mandatory fields marked with an asterisk (*).');
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please ensure both passwords match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerFarmer({
        ...formData,
        email: cleanEmail,
        farmerName: cleanName,
        farmName: cleanFarm
      });
      // Proceeds to location confirmation on map
      navigate('/location');
    } catch (err) {
      setError(err?.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen agri-bg-canvas text-slate-900 flex flex-col justify-between relative overflow-hidden font-sans">
      
      {/* Background Glow Blobs */}
      <div className="absolute top-1/4 left-10 w-96 h-96 bg-paddy-500/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="p-6 relative z-10 flex items-center justify-between max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#14532d] to-paddy-500 flex items-center justify-center shadow-md border border-paddy-400/20">
            <Sprout className="w-6 h-6 text-white stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-[#14532d] via-paddy-700 to-paddy-600 bg-clip-text text-transparent">
              Agri Geo AI
            </h1>
            <p className="text-xs text-slate-500">Paddy Crop Registration Portal</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-earth-50 border border-earth-200 transition-all shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Login</span>
        </button>
      </header>

      {/* Form Area */}
      <main className="flex-1 flex items-center justify-center p-4 relative z-10 my-4">
        <div className="w-full max-w-2xl space-y-6">
          
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Farmer &amp; Paddy Field Registration
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Create your farmer account and register your paddy plot to enroll in Sentinel-2 satellite &amp; XGBoost stress monitoring.
            </p>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#dce4d5] shadow-agri-lg space-y-6">
            
            {/* Error Banner */}
            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-semibold">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Section 1: Farmer Personal Details & Credentials */}
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Step 1: Farmer Personal Details & Account Credentials
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Farmer Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Farmer Full Name *</label>
                    <input
                      type="text"
                      name="farmerName"
                      required
                      value={formData.farmerName}
                      onChange={handleChange}
                      placeholder="e.g. Suresh Patel"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Email Address (Login Username) *</label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="suresh.patel@agrifarm.in"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      Create Password * (min 6 characters)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        required
                        minLength={6}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        required
                        minLength={6}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Farm Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Farm / Plot Name *</label>
                    <input
                      type="text"
                      name="farmName"
                      required
                      value={formData.farmName}
                      onChange={handleChange}
                      placeholder="e.g. Patel Organic Paddy Plot #1"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                </div>
              </div>

              {/* Section 2: Paddy Crop & Stage Parameters */}
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
                  <Wheat className="w-4 h-4" />
                  Step 2: Paddy Crop & Growth Stage Specification
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Crop Variety */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Paddy Crop Variety *</label>
                    <select
                      name="cropType"
                      value={formData.cropType}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    >
                      {PADDY_VARIETIES.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>

                  {/* Field Area Acres */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Field Size (Acres) *</label>
                    <input
                      type="number"
                      step="0.5"
                      name="fieldSizeAcres"
                      required
                      value={formData.fieldSizeAcres}
                      onChange={handleChange}
                      placeholder="5.5"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                </div>

                {/* Crop Growth Stage Selector Radio Cards */}
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Select Current Crop Growth Stage:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {CROP_GROWTH_STAGES.map((stage) => (
                      <button
                        type="button"
                        key={stage.id}
                        onClick={() => setFormData(prev => ({ ...prev, cropStage: stage.id }))}
                        className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                          formData.cropStage === stage.id
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm font-bold'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <span className="text-xs">{stage.id}</span>
                        <span className="text-[10px] text-slate-500 font-normal mt-1">{stage.days}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section 3: Region / Address */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Step 3: Farm Region & District
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-slate-700">District / State</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Karimnagar District, Telangana"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Pincode</label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="505001"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button -> Proceeds to Location Map */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#14532d] to-paddy-600 hover:from-paddy-800 hover:to-paddy-500 disabled:opacity-60 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Farmer Account & Field...</span>
                  </>
                ) : (
                  <>
                    <span>Save & Set Farm Location on Map</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-slate-500 border-t border-slate-200 relative z-10">
        AI-Based Paddy Crop Health Monitoring Portal &copy; 2026
      </footer>

    </div>
  );
}
