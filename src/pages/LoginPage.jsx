import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import paddyHeroImg from '../assets/paddy-hero.jpg';
import { 
  Sprout, 
  Mail, 
  Lock, 
  ArrowRight, 
  Eye, 
  EyeOff,
  AlertCircle,
  Loader2,
  Satellite,
  Cpu
} from 'lucide-react';

export default function LoginPage() {
  const { login, isAuthenticated, isAuthChecking } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (isAuthenticated && !isAuthChecking) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isAuthChecking, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please provide both your registered email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(cleanEmail, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err?.message || 'Invalid email or password. Please verify your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100svh] w-full agri-bg-canvas text-slate-900 flex flex-col justify-between relative overflow-x-hidden font-sans">
      
      {/* Background Decorative Soft Green Blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-paddy-500/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Brand Header */}
      <header className="px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 relative z-10 flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#14532d] to-paddy-500 flex items-center justify-center shadow-md border border-paddy-400/20">
            <Sprout className="w-5 h-5 sm:w-6 sm:h-6 text-white stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-[#14532d] via-paddy-700 to-paddy-600 bg-clip-text text-transparent">
              Agri Geo AI
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500">Paddy Crop Health &amp; Stress Detection System</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline text-xs text-slate-500">New to Agri Geo AI?</span>
          <button
            onClick={() => navigate('/register')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-paddy-800 bg-white/80 hover:bg-paddy-50 border border-paddy-200 shadow-sm transition-all cursor-pointer"
          >
            Farmer Registration
          </button>
        </div>
      </header>

      {/* Main Full-Screen Split Login Section */}
      <main className="flex-1 w-full flex items-stretch px-3 sm:px-6 lg:px-8 py-1.5 sm:py-2.5 relative z-10">
        <div className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 rounded-2xl sm:rounded-3xl overflow-hidden bg-white/95 backdrop-blur-sm border border-[#dce4d5] shadow-agri-lg">
          
          {/* Agricultural Showcase Panel */}
          <div className="lg:col-span-7 relative min-h-[220px] sm:min-h-[280px] lg:min-h-0 flex flex-col justify-between p-6 sm:p-10 lg:p-12 text-white">
            <img
              src={paddyHeroImg}
              alt="Healthy green paddy cultivation field"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#071f12]/70 via-[#0d3320]/55 to-[#071f12]/90" />

            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[11px] font-bold uppercase tracking-wider text-paddy-100">
                <Satellite className="w-3.5 h-3.5 text-paddy-300" />
                Sentinel-2 &amp; XGBoost AI
              </span>
            </div>

            <div className="relative z-10 space-y-3 pt-8 max-w-xl">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight tracking-tight">
                Precision Paddy Stress Detection
              </h2>
              <p className="text-xs sm:text-sm lg:text-base text-emerald-100/90 leading-relaxed">
                Monitor canopy vigor (NDVI), moisture balance (NDWI), biomass (EVI), and local weather forecasts in one unified farmer portal.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-semibold text-paddy-100">
                <span className="px-3 py-1 rounded-full bg-paddy-600/65 border border-paddy-400/40 inline-flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" /> Real-time Analytics
                </span>
              </div>
            </div>
          </div>

          {/* Form Card */}
          <div className="lg:col-span-5 flex flex-col justify-center p-6 sm:p-8 lg:p-10 xl:p-12 bg-white">
            <div className="w-full max-w-md mx-auto space-y-4 sm:space-y-5">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  Farmer Login
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Log in to access your registered paddy field telemetry &amp; XGBoost diagnostics
                </p>
              </div>
              
              {/* Error Banner */}
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-medium">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Email Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    Farmer Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="farmer@agrifarm.in"
                      className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all pr-10 placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Keep me signed in</span>
                  </label>
                </div>

                {/* Login Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#14532d] to-paddy-600 hover:from-paddy-800 hover:to-paddy-500 disabled:opacity-60 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Login to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Register Footer Switch */}
              <div className="text-center text-xs text-slate-500 pt-3 border-t border-slate-100">
                Don't have a registered farm account?{' '}
                <button
                  onClick={() => navigate('/register')}
                  className="font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  Register Here
                </button>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="px-4 sm:px-6 lg:px-8 py-2.5 text-center text-xs text-slate-500 relative z-10 w-full">
        AI-Based Paddy Crop Health Monitoring and Early Stress Detection System &copy; 2026
      </footer>

    </div>
  );
}
