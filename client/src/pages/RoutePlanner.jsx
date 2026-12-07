import React, { useState, useEffect } from 'react';
import { 
  Navigation, 
  MapPin, 
  BatteryCharging, 
  Zap, 
  AlertTriangle, 
  CheckCircle2, 
  Car, 
  Clock, 
  ArrowRight,
  ShieldCheck,
  Compass,
  Sparkles,
  Search
} from 'lucide-react';
import { StationMap } from '../components/StationMap';
import { BookingModal } from '../components/BookingModal';
import { LocationAutocomplete, useDatasetLocations } from '../components/LocationAutocomplete';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { calculateRouteMetrics, fetchRoadRoute } from '../utils/geoDistance';

export const RoutePlanner = ({ openAuthModal }) => {
  const { user, vehicles, activeVehicle, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const { locations: datasetLocations } = useDatasetLocations();

  // Quick Presets
  const presets = [
    { label: 'Tank Bund to Bachupally', start: 'Tank Bund', dest: 'Bachupally' },
    { label: 'Gachibowli to RGIA Airport (NH-44)', start: 'Gachibowli', dest: 'Shamshabad' },
    { label: 'Secunderabad to Warangal (NH-163)', start: 'Secunderabad', dest: 'Warangal' },
    { label: 'LB Nagar to Suryapet (NH-65)', start: 'LB Nagar', dest: 'Suryapet' },
    { label: 'Adilabad to Karimnagar', start: 'Adilabad', dest: 'Karimnagar' }
  ];

  const [startPoint, setStartPoint] = useState('Tank Bund');
  const [destination, setDestination] = useState('Bachupally');
  const [startOverride, setStartOverride] = useState(null);
  const [destOverride, setDestOverride] = useState(null);
  const [soc, setSoc] = useState(25); // 25% battery SoC
  const [allStations, setAllStations] = useState([]);
  const [recommendedStation, setRecommendedStation] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [routeMetrics, setRouteMetrics] = useState(() => calculateRouteMetrics('Tank Bund', 'Bachupally'));
  const [routeLoading, setRouteLoading] = useState(false);

  // Resolve the real driving route (OSRM) whenever start / destination changes.
  // The instant local estimate is shown while the road route loads.
  useEffect(() => {
    if (!startPoint.trim() || !destination.trim()) return;

    let cancelled = false;
    const controller = new AbortController();
    setRouteMetrics(
      calculateRouteMetrics(startPoint, destination, {
        startOverride,
        destOverride,
        dynamicLocations: datasetLocations
      })
    );
    setRouteLoading(true);

    const timer = setTimeout(() => {
      fetchRoadRoute(startPoint, destination, {
        signal: controller.signal,
        startOverride,
        destOverride,
        dynamicLocations: datasetLocations
      })
        .then((metrics) => {
          if (!cancelled) setRouteMetrics(metrics);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setRouteLoading(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [startPoint, destination, startOverride, destOverride, datasetLocations]);

  // Fetch stations for recommendation
  useEffect(() => {
    fetch('/api/stations')
      .then(res => res.json())
      .then(data => {
        setAllStations(data.stations || []);
      })
      .catch(console.error);
  }, []);

  // Configured vehicle
  const vehicle = activeVehicle || (vehicles.length > 0 ? vehicles[0] : {
    vehicle_name: 'Tata Nexon EV Max',
    battery_capacity_kwh: 40.5,
    max_range_km: 437,
    connector_type: 'CCS-II DC'
  });

  const tripDistance = routeMetrics.distanceKm;
  const remainingRangeKm = Math.round((soc / 100) * vehicle.max_range_km);
  const needsCharging = remainingRangeKm < tripDistance || (soc <= 15);

  // Auto-find recommended mid-route station
  useEffect(() => {
    if (needsCharging && allStations.length > 0) {
      // Find nearest station midway between start and dest
      const midLat = (routeMetrics.startCoord.lat + routeMetrics.destCoord.lat) / 2;
      const midLng = (routeMetrics.startCoord.lng + routeMetrics.destCoord.lng) / 2;

      let closest = allStations[0];
      let minDiff = 999;
      allStations.forEach(st => {
        const diff = Math.hypot(st.latitude - midLat, st.longitude - midLng);
        if (diff < minDiff && st.status === 'Operational') {
          minDiff = diff;
          closest = st;
        }
      });
      setRecommendedStation(closest);
    } else {
      setRecommendedStation(null);
    }
  }, [needsCharging, allStations, routeMetrics]);

  // Route map polyline points — real road geometry when available
  const routePoints =
    routeMetrics.geometry && routeMetrics.geometry.length > 1
      ? routeMetrics.geometry
      : [
          routeMetrics.startCoord,
          ...(recommendedStation && needsCharging
            ? [{ lat: recommendedStation.latitude, lng: recommendedStation.longitude }]
            : []),
          routeMetrics.destCoord
        ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
          <Navigation className="w-8 h-8 text-emerald-400 stroke-[2.5]" />
          <span>{t('plan_trip_title')}</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          {t('route_subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Control Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-4 shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>{t('route_config')}</span>
            </h3>

            {/* Quick Presets */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1.5">{t('quick_routes')}:</label>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setStartOverride(null);
                      setDestOverride(null);
                      setStartPoint(p.start);
                      setDestination(p.dest);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      startPoint === p.start && destination === p.dest
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Start and Destination Inputs with Live Dataset Auto-Suggestion */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>{t('start_point')}</span>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    Lat: {routeMetrics.startCoord.lat.toFixed(4)}, Lng: {routeMetrics.startCoord.lng.toFixed(4)}
                  </span>
                </label>
                <LocationAutocomplete
                  value={startPoint}
                  onChange={(val) => {
                    setStartPoint(val);
                    setStartOverride(null);
                  }}
                  onSelect={(item) => {
                    if (!item) {
                      setStartOverride(null);
                      return;
                    }
                    if (item.lat && item.lng) {
                      setStartOverride({ lat: item.lat, lng: item.lng, name: item.label });
                    }
                  }}
                  locationsProp={datasetLocations}
                  placeholder="Type start area, district, or station..."
                  icon={MapPin}
                  iconClassName="text-emerald-400"
                  inputClassName="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-8 py-2 text-xs text-white font-medium focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>{t('destination')}</span>
                  <span className="text-[10px] text-teal-400 font-mono">
                    Lat: {routeMetrics.destCoord.lat.toFixed(4)}, Lng: {routeMetrics.destCoord.lng.toFixed(4)}
                  </span>
                </label>
                <LocationAutocomplete
                  value={destination}
                  onChange={(val) => {
                    setDestination(val);
                    setDestOverride(null);
                  }}
                  onSelect={(item) => {
                    if (!item) {
                      setDestOverride(null);
                      return;
                    }
                    if (item.lat && item.lng) {
                      setDestOverride({ lat: item.lat, lng: item.lng, name: item.label });
                    }
                  }}
                  locationsProp={datasetLocations}
                  placeholder="Type destination area, district, or station..."
                  icon={MapPin}
                  iconClassName="text-teal-400"
                  inputClassName="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-8 py-2 text-xs text-white font-medium focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Battery SoC Slider */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <BatteryCharging className="w-4 h-4 text-emerald-400" />
                  <span>{t('current_soc')}</span>
                </span>
                <span className={`text-sm font-black px-2 py-0.5 rounded-lg ${
                  soc < 20 ? 'bg-rose-500/20 text-rose-400' : soc < 40 ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {soc}% SoC
                </span>
              </div>

              <input
                type="range"
                min="5"
                max="100"
                value={soc}
                onChange={(e) => setSoc(parseInt(e.target.value))}
                className="w-full accent-emerald-500 h-2 bg-slate-700 rounded-lg cursor-pointer"
              />

              <div className="flex justify-between text-[10px] text-slate-500">
                <span>Critical 5%</span>
                <span>Warning 15%</span>
                <span>Full 100%</span>
              </div>
            </div>

            {/* Vehicle Specs Bar */}
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700/80 text-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 uppercase">{t('configured_vehicle')}</span>
                <p className="font-bold text-white">{vehicle.vehicle_name}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase">{t('total_capacity')}</span>
                <p className="font-mono text-emerald-400 font-bold">{vehicle.battery_capacity_kwh} kWh ({vehicle.max_range_km} km max)</p>
              </div>
            </div>

          </div>

          {/* Analysis Result Card with Real Driving Distance */}
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-4 shadow-xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Real Highway & City Driving Analysis
            </h4>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3.5 rounded-xl bg-slate-800 border border-slate-700">
                <span className="text-[11px] text-slate-400">{t('trip_distance')}</span>
                <p className="text-2xl font-black text-white">
                  {tripDistance} km
                  {routeLoading && <span className="ml-1 inline-block w-3 h-3 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin align-middle" />}
                </p>
                <span className={`text-[10px] block mt-0.5 ${routeMetrics.isLive ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {routeMetrics.isLive
                    ? `Live road route${routeMetrics.durationMin ? ` • ~${routeMetrics.durationMin} min` : ''}`
                    : 'Estimated road distance'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800 border border-slate-700">
                <span className="text-[11px] text-slate-400">{t('estimated_range')}</span>
                <p className={`text-2xl font-black ${needsCharging ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {remainingRangeKm} km
                </p>
                <span className="text-[10px] text-slate-400 block mt-0.5">at {soc}% charge</span>
              </div>
            </div>

            {/* Alert / Recommendation Box */}
            {needsCharging ? (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-rose-300 text-sm">{t('battery_alert_title')}</h5>
                    <p className="text-rose-200/90 mt-0.5 leading-relaxed">
                      {t('battery_alert_msg')}
                    </p>
                  </div>
                </div>

                {recommendedStation && (
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-rose-500/30 text-left space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        ⚡ {t('recommended_hub')}
                      </span>
                      <span className="text-xs font-bold text-emerald-400">₹{recommendedStation.tariff_inr_per_kwh}/kWh</span>
                    </div>

                    <div>
                      <h6 className="font-bold text-white text-xs">{recommendedStation.station_name}</h6>
                      <p className="text-[11px] text-slate-400">{recommendedStation.exact_street_address}, {recommendedStation.area}</p>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-emerald-400 font-semibold">
                      <span>✓ {recommendedStation.available_ports} Ports Available</span>
                      <span>✓ 60kW DC Supercharger</span>
                    </div>

                    <button
                      onClick={() => {
                        if (!isAuthenticated) openAuthModal('customer');
                        else setIsBookingOpen(true);
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 mt-2"
                    >
                      <Zap className="w-4 h-4" />
                      <span>{t('proceed_booking')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  <strong>{t('battery_sufficient')}</strong> Remaining range ({remainingRangeKm} km) exceeds trip length ({tripDistance} km).
                </span>
              </div>
            )}
          </div>

        </div>

        {/* Right Map View (7 cols) */}
        <div className="lg:col-span-7 h-[540px] sticky top-24">
          <StationMap
            stations={allStations}
            selectedStation={recommendedStation}
            onSelectStation={(st) => setRecommendedStation(st)}
            routePoints={routePoints}
          />
        </div>

      </div>

      {/* Booking Checkout Modal for recommended station */}
      {isBookingOpen && recommendedStation && (
        <BookingModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          station={recommendedStation}
        />
      )}

    </div>
  );
};
