import React from 'react';
import { Zap, Shield, Phone, Mail, MapPin, Heart } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const Footer = ({ setCurrentTab }) => {
  const { t } = useLanguage();

  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 py-12 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Portal Info */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-black">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <span className="font-extrabold text-white text-base tracking-tight">
              Telangana EV Portal
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Official Electric Vehicle Charging and Route Planning Network supported by Telangana State Renewable Energy Development Corporation (TSREDCO) & TSSPDCL.
          </p>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
            <Shield className="w-3.5 h-3.5" />
            <span>Govt. of Telangana EV Initiative</span>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-sm font-bold text-slate-200 mb-3 uppercase tracking-wider">Quick Navigation</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <button onClick={() => setCurrentTab('stations')} className="hover:text-emerald-400 transition-colors">
                {t('search_station')}
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentTab('route')} className="hover:text-emerald-400 transition-colors">
                {t('route_planner')}
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentTab('tariffs')} className="hover:text-emerald-400 transition-colors">
                {t('tariff_board')}
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentTab('bookings')} className="hover:text-emerald-400 transition-colors">
                {t('my_bookings')}
              </button>
            </li>
          </ul>
        </div>

        {/* Major Telangana EV Corridors */}
        <div>
          <h4 className="text-sm font-bold text-slate-200 mb-3 uppercase tracking-wider">EV Corridors & Hubs</h4>
          <ul className="space-y-1.5 text-xs text-slate-400">
            <li className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Hyderabad IT Corridor (Gachibowli - HITEC City)</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>RGIA Shamshabad Airport Express (NH-44)</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Hyderabad - Warangal Smart Highway (NH-163)</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Hyderabad - Vijayawada Expressway (NH-65)</span>
            </li>
          </ul>
        </div>

        {/* Support & Helpline */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">24/7 EV Assistance</h4>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Phone className="w-4 h-4 text-emerald-400" />
              <span className="font-bold text-white">Toll-Free: 1800-425-0033</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <Mail className="w-4 h-4 text-emerald-400" />
              <span>evsupport@telangana.gov.in</span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-800">
              Emergency roadside low-battery towing & mobile EV fast chargers available across ORR & Telangana National Highways.
            </p>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto pt-8 mt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <p>© 2026 Government of Telangana. All rights reserved. TSREDCO EV Infrastructure.</p>
        <p className="flex items-center gap-1">
          Designed for Green Mobility in Telangana <Heart className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
        </p>
      </div>
    </footer>
  );
};
