import React, { useState } from 'react';
import {
  Zap,
  MapPin,
  Navigation,
  DollarSign,
  Calendar,
  ShieldCheck,
  Wrench,
  UserCheck,
  ArrowRight,
  Search,
  Activity,
  CheckCircle,
  Sparkles,
  PhoneCall,
  Layers,
  Shield,
  Gauge,
  BatteryCharging,
  Radio,
  Clock3,
  TrendingUp,
  Cpu,
  Route,
  BadgeCheck
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

const tickerItems = [
  'Live charger telemetry',
  'NH-44 & NH-65 corridor coverage',
  'Instant QR / OTP booking passes',
  'Off-peak night charging discounts',
  'SLA-backed fault repairs',
  'TSREDCO certified network'
];

export const WelcomeLanding = ({ setCurrentTab, openAuthModal, onSearchLocation }) => {
  const { t } = useLanguage();
  const { isAuthenticated, role, quickDemoLogin } = useAuth();
  const [heroLocation, setHeroLocation] = useState('');

  return (
    <div className="pb-20">

      {/* ============ HERO ============ */}
      <section className="hero-aurora relative overflow-hidden border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-12 items-center">

            {/* Left: message */}
            <div className="reveal-up relative z-10">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold tracking-wide uppercase shadow-lg shadow-emerald-500/10 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                {t('government_badge')}
              </div>

              <p className="mt-7 text-[11px] sm:text-xs font-extrabold tracking-[0.28em] text-emerald-400 uppercase">
                {t('portal_title')}
              </p>

              <h1 className="mt-3 text-4xl sm:text-5xl lg:text-[3.9rem] font-black text-white leading-[1.02] tracking-tight">
                {t('welcome_heading')}
                <span className="block mt-3 brand-text">{t('portal_subtitle')}</span>
              </h1>

              <p className="mt-6 max-w-xl text-sm sm:text-base text-slate-300 leading-relaxed">
                {t('tagline')}
              </p>

              {/* Quick Location Search Bar with Live Dataset Auto-Suggestion */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onSearchLocation) onSearchLocation(heroLocation);
                  else setCurrentTab('stations');
                }}
                className="mt-7 max-w-xl flex flex-col sm:flex-row gap-2.5"
              >
                <div className="flex-1">
                  <LocationAutocomplete
                    value={heroLocation}
                    onChange={setHeroLocation}
                    onSelect={(item) => {
                      if (item && onSearchLocation) {
                        onSearchLocation(item.searchValue || item.label);
                      }
                    }}
                    placeholder={t('search_placeholder')}
                    icon={Search}
                    iconClassName="text-emerald-400"
                    inputClassName="w-full bg-slate-900/90 text-white border border-slate-700/90 rounded-2xl pl-10 pr-9 py-3.5 text-xs sm:text-sm focus:outline-none focus:border-emerald-400 shadow-xl"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 shrink-0 transition-all"
                >
                  <Search className="w-4 h-4 stroke-[2.5]" />
                  <span>{t('search_station')}</span>
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setCurrentTab('stations')}
                  className="group flex items-center gap-2.5 px-7 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-slate-950 font-black text-sm shadow-2xl shadow-emerald-500/30 transition-all hover:scale-[1.03] active:scale-95"
                >
                  <Search className="w-5 h-5 stroke-[2.5]" />
                  <span>{t('search_station')}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => setCurrentTab('route')}
                  className="flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800 text-white font-bold text-sm border border-slate-700 transition-all hover:border-teal-500/70"
                >
                  <Navigation className="w-5 h-5 text-teal-400" />
                  <span>{t('route_planner')}</span>
                </button>

                {!isAuthenticated && (
                  <button
                    onClick={() => openAuthModal('customer')}
                    className="flex items-center gap-2 px-5 py-4 rounded-2xl text-emerald-300 hover:text-white font-bold text-sm border border-emerald-500/30 hover:border-emerald-400 transition-all"
                  >
                    <UserCheck className="w-5 h-5" />
                    <span>{t('login')}</span>
                  </button>
                )}
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5"><BadgeCheck className="w-4 h-4 text-emerald-400" /> Govt. verified network</span>
                <span className="flex items-center gap-1.5"><Radio className="w-4 h-4 text-teal-400" /> Live OCPP telemetry</span>
                <span className="flex items-center gap-1.5"><Clock3 className="w-4 h-4 text-amber-400" /> 24/7 support</span>
              </div>
            </div>

            {/* Right: live console */}
            <div className="relative z-10">
              <div className="absolute -inset-6 bg-emerald-500/10 blur-3xl rounded-full" />
              <div className="relative rounded-[1.9rem] border border-slate-700/80 bg-slate-900/70 backdrop-blur-xl p-5 shadow-2xl float-soft">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Live grid</span>
                  </div>
                  <span className="chip chip-live text-emerald-300 border-emerald-500/30 bg-emerald-500/10">Online</span>
                </div>

                <div className="mt-5 rounded-2xl bg-slate-950/80 border border-slate-800 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Gachibowli 60kW DC</p>
                      <p className="text-2xl font-black text-white mt-0.5">82%</p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                      <BatteryCharging className="w-6 h-6 text-emerald-400" />
                    </div>
                  </div>
                  <div className="mt-3 charge-line" />
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-slate-900 py-2">
                      <p className="text-[9px] uppercase text-slate-500 font-bold">Power</p>
                      <p className="text-xs font-black text-emerald-400">58.4 kW</p>
                    </div>
                    <div className="rounded-lg bg-slate-900 py-2">
                      <p className="text-[9px] uppercase text-slate-500 font-bold">Ports free</p>
                      <p className="text-xs font-black text-white">3 / 6</p>
                    </div>
                    <div className="rounded-lg bg-slate-900 py-2">
                      <p className="text-[9px] uppercase text-slate-500 font-bold">Rate</p>
                      <p className="text-xs font-black text-teal-400">₹19.5</p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-850 border border-slate-800 p-3.5">
                    <Gauge className="w-4 h-4 text-amber-400" />
                    <p className="mt-2 text-lg font-black text-white">99.4%</p>
                    <p className="text-[10px] text-slate-400 font-semibold">{t('stat_uptime')}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-850 border border-slate-800 p-3.5">
                    <Wrench className="w-4 h-4 text-teal-400" />
                    <p className="mt-2 text-lg font-black text-white">&lt; 4 hrs</p>
                    <p className="text-[10px] text-slate-400 font-semibold">{t('stat_repair_sla')}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-500/15 to-teal-500/5 border border-emerald-500/25 px-4 py-3">
                  <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-bold">
                    <Sparkles className="w-4 h-4" />
                    <span>Night charging from ₹14.0/kWh</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-300" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live stat strip */}
        <div className="border-t border-slate-800/80 bg-slate-950/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: '100+', label: t('stat_verified_ports'), tone: 'text-white' },
              { value: '99.4%', label: t('stat_uptime'), tone: 'text-emerald-400' },
              { value: '₹14.0', label: t('stat_offpeak'), tone: 'text-teal-400' },
              { value: '< 4 hrs', label: t('stat_repair_sla'), tone: 'text-amber-400' }
            ].map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-2.5">
                <span className={`text-xl sm:text-2xl font-black ${stat.tone}`}>{stat.value}</span>
                <span className="text-[10px] sm:text-[11px] text-slate-400 font-semibold leading-tight">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ticker */}
      <div className="marquee-mask border-b border-slate-800/70 bg-slate-950/80 py-2.5">
        <div className="marquee">
          {[...tickerItems, ...tickerItems].map((item, idx) => (
            <span key={idx} className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Zap className="w-3 h-3 text-emerald-500" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* ============ ROLES ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-emerald-400">{t('quick_features')}</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-white">{t('role_card_cust_title').split(' ')[0]} · Admin · Field Ops</h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400 max-w-xl">
              Three purpose-built workspaces: a driver app, a statewide command center and a station field console.
            </p>
          </div>
          <span className="chip">Role-based access</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Customer */}
          <div className="bento-card p-6 flex flex-col justify-between group">
            <div>
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <UserCheck className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-4xl font-black text-slate-800">01</span>
              </div>
              <h3 className="mt-5 text-lg font-black text-white">{t('role_card_cust_title')}</h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">{t('role_card_cust_desc')}</p>
              <ul className="mt-4 space-y-2 text-[11px] text-slate-300">
                {['Real-time port availability map', 'Smart highway range analyzer', 'Dynamic QR / OTP booking pass'].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 space-y-2">
              <button
                onClick={() => (isAuthenticated && role === 'customer' ? setCurrentTab('stations') : openAuthModal('customer'))}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <span>{t('enter_customer_portal')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => quickDemoLogin('customer')} className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-emerald-300 text-[11px] font-semibold border border-slate-700 transition-colors">
                {t('demo_login')}: Ananya Sharma
              </button>
            </div>
          </div>

          {/* Admin */}
          <div className="bento-card bento-card--command p-6 flex flex-col justify-between group">
            <div>
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Shield className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-4xl font-black text-slate-800">02</span>
              </div>
              <h3 className="mt-5 text-lg font-black text-white">{t('role_card_admin_title')}</h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">{t('role_card_admin_desc')}</p>
              <ul className="mt-4 space-y-2 text-[11px] text-slate-300">
                {['Predictive demand heatmap', 'Dataset import & station registry', 'Fault dispatch with SLA timers'].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-sky-400 mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 space-y-2">
              <button
                onClick={() => (isAuthenticated && role === 'admin' ? setCurrentTab('admin') : openAuthModal('admin'))}
                className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <span>{t('enter_admin_portal')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => quickDemoLogin('admin')} className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-sky-300 text-[11px] font-semibold border border-slate-700 transition-colors">
                {t('demo_login')}: TSREDCO Director
              </button>
            </div>
          </div>

          {/* Service */}
          <div className="bento-card bento-card--ops p-6 flex flex-col justify-between group">
            <div>
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Wrench className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-4xl font-black text-slate-800">03</span>
              </div>
              <h3 className="mt-5 text-lg font-black text-white">{t('role_card_service_title')}</h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">{t('role_card_service_desc')}</p>
              <ul className="mt-4 space-y-2 text-[11px] text-slate-300">
                {['Repair requests with SLA countdown', '9-point preventive checklist', 'Spare parts requisition'].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 space-y-2">
              <button
                onClick={() => (isAuthenticated && role === 'service_person' ? setCurrentTab('service') : openAuthModal('service_person'))}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <span>{t('enter_service_portal')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => quickDemoLogin('service_person')} className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-amber-300 text-[11px] font-semibold border border-slate-700 transition-colors">
                {t('demo_login')}: K. Ramesh Kumar
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============ BENTO FEATURES ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

          <button onClick={() => setCurrentTab('stations')} className="bento-card lg:col-span-5 p-6 text-left group">
            <div className="flex items-center justify-between">
              <MapPin className="w-6 h-6 text-emerald-400" />
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
            </div>
            <h3 className="mt-6 text-lg font-black text-white">{t('find_stations_title')}</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Filter by connector, vehicle, amenity and operator. See live port colours on an interactive map before you drive.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {['CCS-II DC', 'Type-2 AC', 'LECCS', 'Bharat DC-001'].map((chip) => (
                <span key={chip} className="chip">{chip}</span>
              ))}
            </div>
          </button>

          <button onClick={() => setCurrentTab('route')} className="bento-card lg:col-span-4 p-6 text-left group">
            <div className="flex items-center justify-between">
              <Route className="w-6 h-6 text-teal-400" />
              <span className="chip chip-live text-teal-300 border-teal-500/30">Live</span>
            </div>
            <h3 className="mt-6 text-lg font-black text-white">{t('route_planner')}</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Real road distances, battery-range warnings and an automatic mid-route charging recommendation.
            </p>
            <div className="mt-5 rounded-xl bg-slate-950/70 border border-slate-800 p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase text-slate-500 font-bold">Tank Bund → Bachupally</p>
                <p className="text-sm font-black text-white">Live road route</p>
              </div>
              <Navigation className="w-5 h-5 text-teal-400" />
            </div>
          </button>

          <button onClick={() => setCurrentTab('tariffs')} className="bento-card lg:col-span-3 p-6 text-left group">
            <DollarSign className="w-6 h-6 text-emerald-300" />
            <h3 className="mt-6 text-lg font-black text-white">{t('tariff_board')}</h3>
            <p className="mt-2 text-xs text-slate-400">Compare every connector rate, surge window and idle fee.</p>
            <p className="mt-5 text-3xl font-black text-emerald-400">₹14<span className="text-sm text-slate-400 font-semibold">/kWh</span></p>
            <p className="text-[10px] text-slate-500 uppercase font-bold">Night starting rate</p>
          </button>

          <button onClick={() => setCurrentTab('bookings')} className="bento-card lg:col-span-3 p-6 text-left group">
            <Calendar className="w-6 h-6 text-purple-400" />
            <h3 className="mt-5 text-base font-black text-white">{t('my_bookings')}</h3>
            <p className="mt-2 text-xs text-slate-400">QR pass, start PIN, reschedule and refunds.</p>
          </button>

          <div className="bento-card lg:col-span-3 p-6">
            <Activity className="w-6 h-6 text-sky-400" />
            <h3 className="mt-5 text-base font-black text-white">Live network</h3>
            <div className="mt-3 space-y-2">
              <div className="flex justify-between text-[11px] text-slate-400"><span>Ports online</span><span className="text-emerald-400 font-bold">96</span></div>
              <div className="charge-line" />
              <div className="flex justify-between text-[11px] text-slate-400"><span>Faults open</span><span className="text-amber-400 font-bold">3</span></div>
            </div>
          </div>

          <div className="bento-card lg:col-span-3 p-6">
            <Cpu className="w-6 h-6 text-teal-400" />
            <h3 className="mt-5 text-base font-black text-white">OCPP 1.6-J</h3>
            <p className="mt-2 text-xs text-slate-400">Every charger streams heartbeat, power and fault telemetry to the state grid.</p>
          </div>

          <button
            onClick={() => alert('TSREDCO 24/7 EV Helpline: Call 1800-425-0033 for roadside emergency or assistance.')}
            className="bento-card lg:col-span-3 p-6 text-left group border-rose-500/25"
          >
            <PhoneCall className="w-6 h-6 text-rose-400" />
            <h3 className="mt-5 text-base font-black text-white">{t('support')}</h3>
            <p className="mt-2 text-lg font-black text-rose-300">1800-425-0033</p>
            <p className="text-[10px] text-slate-500 uppercase font-bold">Roadside emergency</p>
          </button>
        </div>
      </section>

      {/* Trust strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-black text-white text-base flex items-center gap-2">
                {t('government_badge')}
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Built for the Green Mobility & EV Infrastructure programme — managed by TSREDCO with TSSPDCL distribution support.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <Layers className="w-4 h-4 text-teal-400" />
            <span>OpenStreetMap · OCPP · UPI · 3D-Secure</span>
          </div>
        </div>
      </section>

    </div>
  );
};
