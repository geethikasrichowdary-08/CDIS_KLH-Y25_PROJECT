import React, { useState } from 'react';
import { X, User, Lock, Mail, Phone, Shield, Wrench, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export const AuthModal = ({ isOpen, onClose, defaultRole = 'customer' }) => {
  const { login, register, quickDemoLogin, loading } = useAuth();
  const { t } = useLanguage();

  const [activeRole, setActiveRole] = useState(defaultRole);
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (isRegisterMode && activeRole === 'customer') {
      const res = await register(name, email, password, mobile);
      if (res.success) {
        setSuccessMsg('Account created successfully! Welcome to Telangana EV.');
        setTimeout(() => {
          onClose();
        }, 800);
      } else {
        setErrorMsg(res.error || 'Failed to register.');
      }
    } else {
      const res = await login(email, password, activeRole);
      if (res.success) {
        setSuccessMsg('Logged in successfully!');
        setTimeout(() => {
          onClose();
        }, 800);
      } else {
        setErrorMsg(res.error || 'Failed to login.');
      }
    }
  };

  const handleDemoLogin = async (roleType) => {
    setErrorMsg('');
    setSuccessMsg('');
    const res = await quickDemoLogin(roleType);
    if (res.success) {
      setSuccessMsg(`Logged in as ${roleType === 'admin' ? 'Admin' : roleType === 'service_person' ? 'Station Head' : 'Customer'}!`);
      setTimeout(() => {
        onClose();
      }, 600);
    } else {
      setErrorMsg(res.error || 'Demo login failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-lg bg-black/20 hover:bg-black/40 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold">Telangana EV Portal</h3>
          </div>
          <p className="text-xs text-emerald-100">
            {isRegisterMode ? 'Create your new EV Driver profile' : 'Sign in to access real-time bookings & dashboards'}
          </p>

          {/* Role selector tabs */}
          <div className="grid grid-cols-3 gap-1 bg-black/25 p-1 rounded-xl mt-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setActiveRole('customer');
                setErrorMsg('');
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeRole === 'customer' ? 'bg-white text-slate-900 shadow-md' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Customer</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveRole('admin');
                setIsRegisterMode(false);
                setErrorMsg('');
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeRole === 'admin' ? 'bg-white text-slate-900 shadow-md' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveRole('service_person');
                setIsRegisterMode(false);
                setErrorMsg('');
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
                activeRole === 'service_person' ? 'bg-white text-slate-900 shadow-md' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Station Head</span>
            </button>
          </div>
        </div>

        {/* Body Form */}
        <div className="p-6 space-y-4">
          
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <span className="font-bold">Error:</span> {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 text-sm">
            
            {isRegisterMode && activeRole === 'customer' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Chandra"
                    className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    activeRole === 'admin'
                      ? 'admin@telanganaev.gov.in'
                      : activeRole === 'service_person'
                      ? 'service@telanganaev.gov.in'
                      : 'customer@gmail.com'
                  }
                  className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {isRegisterMode && activeRole === 'customer' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Mobile Number (SMS / WhatsApp OTP)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98490 00000"
                    className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isRegisterMode ? 'Create Customer Account' : `Sign In as ${activeRole === 'admin' ? 'Admin' : activeRole === 'service_person' ? 'Station Head' : 'Customer'}`}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle between Login and Register for customer */}
          {activeRole === 'customer' && (
            <div className="text-center pt-2 text-xs text-slate-400">
              {isRegisterMode ? (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(false)}
                    className="text-emerald-400 font-semibold hover:underline"
                  >
                    Log in here
                  </button>
                </>
              ) : (
                <>
                  New EV User in Telangana?{' '}
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(true)}
                    className="text-emerald-400 font-semibold hover:underline"
                  >
                    Create Customer Account
                  </button>
                </>
              )}
            </div>
          )}

          {/* 1-Click Instant Demo Login Helpers */}
          <div className="pt-3 border-t border-slate-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 text-center">
              Instant 1-Click Test Access:
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('customer')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-left transition-all group"
              >
                <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-bold">
                  <User className="w-3.5 h-3.5" />
                  <span>Customer</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">Ananya S.</p>
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('admin')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-left transition-all group"
              >
                <div className="flex items-center gap-1.5 text-teal-400 text-[11px] font-bold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">TSREDCO</p>
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('service_person')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-left transition-all group"
              >
                <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-bold">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Station Head</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">Ramesh K.</p>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
