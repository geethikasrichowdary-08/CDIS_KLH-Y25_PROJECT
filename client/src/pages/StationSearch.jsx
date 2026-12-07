import React, { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Filter, 
  Heart, 
  Star, 
  Zap, 
  Navigation, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Sparkles, 
  Car, 
  ArrowUpDown,
  X,
  Phone,
  AlertTriangle,
  UserPlus
} from 'lucide-react';
import { StationMap } from '../components/StationMap';
import { BookingModal } from '../components/BookingModal';
import { LocationAutocomplete } from '../components/LocationAutocomplete';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';

export const StationSearch = ({ openAuthModal, initialSearchTerm = '' }) => {
  const { user, isAuthenticated, activeVehicle } = useAuth();
  const { t } = useLanguage();
  const { liveEvent } = useSocket();

  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [favouriteIds, setFavouriteIds] = useState(new Set());
  const [suggestions, setSuggestions] = useState([]);

  // Search & Filter states
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [selectedConnector, setSelectedConnector] = useState('');
  const [selectedVehicleType, setSelectedVehicleType] = useState('');
  const [selectedAmenity, setSelectedAmenity] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState('recommended'); // 'recommended', 'cheapest', 'rating'
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'favourites'
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    if (initialSearchTerm) {
      setSearchTerm(initialSearchTerm);
    }
  }, [initialSearchTerm]);

  // Auto-apply connector filter from activeVehicle if set
  useEffect(() => {
    if (activeVehicle && activeVehicle.connector_type) {
      setSelectedConnector(activeVehicle.connector_type);
    }
  }, [activeVehicle]);

  // Fetch Stations
  const fetchStations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('q', searchTerm);
      if (selectedConnector) params.append('connector', selectedConnector);
      if (selectedVehicleType) params.append('vehicle', selectedVehicleType);
      if (selectedAmenity) params.append('amenity', selectedAmenity);
      if (availableOnly) params.append('available_only', 'true');
      if (sortBy === 'cheapest') params.append('cheapest', 'true');
      if (sortBy === 'rating') params.append('highest_rated', 'true');

      const res = await fetch(`/api/stations?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const list = data.stations || [];
        setStations(list);
        if (list.length > 0) {
          setSelectedStation((prev) =>
            prev && list.some((s) => s.station_id === prev.station_id) ? prev : list[0]
          );
        } else {
          setSelectedStation(null);
        }
      }
    } catch (err) {
      console.error('Failed to fetch stations:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Favourites
  const fetchFavourites = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetch('/api/stations/user/favourites', {
        headers: { Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        const ids = new Set((data.favourites || []).map(f => f.station_id));
        setFavouriteIds(ids);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch Smart Suggestions
  const fetchSuggestions = async () => {
    try {
      const res = await fetch('/api/bookings/suggestions');
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStations();
    fetchSuggestions();
    fetchFavourites();
  }, [searchTerm, selectedConnector, selectedVehicleType, selectedAmenity, availableOnly, sortBy, liveEvent]);

  // Toggle Favourite
  const toggleFavourite = async (stationId, e) => {
    if (e) e.stopPropagation();
    if (!isAuthenticated) {
      openAuthModal('customer');
      return;
    }
    try {
      const res = await fetch(`/api/stations/${stationId}/favourite`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        const next = new Set(favouriteIds);
        if (data.isFavourite) next.add(stationId);
        else next.delete(stationId);
        setFavouriteIds(next);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Join Waitlist
  const handleJoinWaitlist = async (stationId) => {
    if (!isAuthenticated) {
      openAuthModal('customer');
      return;
    }
    try {
      const res = await fetch('/api/bookings/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({
          station_id: stationId,
          connector_type: selectedConnector || 'CCS-II DC',
          preferred_time: 'Next Available Slot'
        })
      });
      const data = await res.json();
      if (res.ok) {
        setStatusNotice('Joined Waitlist! You will be immediately notified via SMS and App Notification when a slot frees up.');
        setTimeout(() => setStatusNotice(''), 6000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Open Direct Navigation in Google Maps
  const handleGetDirections = (station) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`;
    window.open(url, '_blank');
  };

  const displayedStations = activeTab === 'favourites'
    ? stations.filter(s => favouriteIds.has(s.station_id))
    : stations;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Title & Active Vehicle indicator */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <span>{t('find_stations_title')}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
              {displayedStations.length} Hubs
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time telemetry, live connector statuses, and instant slot reservations across Hyderabad & Telangana highways.
          </p>
        </div>

        {activeVehicle && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-emerald-500/30 text-xs">
            <Car className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-300">Active EV:</span>
            <span className="font-bold text-white">{activeVehicle.vehicle_name}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-bold uppercase">
              {activeVehicle.connector_type}
            </span>
          </div>
        )}
      </div>

      {/* Smart Slot Suggestions Ticker */}
      {suggestions.length > 0 && (
        <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 mb-2">
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>AI Smart Slot Recommendations:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {suggestions.map((sug, idx) => (
              <div
                key={idx}
                onClick={() => setSelectedStation(sug.station)}
                className="p-2.5 rounded-xl bg-slate-850/80 hover:bg-slate-800 border border-slate-700/60 cursor-pointer transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      {sug.tag}
                    </span>
                    <span className="text-xs font-black text-emerald-400">{sug.rate}</span>
                  </div>
                  <h5 className="font-bold text-xs text-white mt-1.5 truncate">{sug.station.station_name}</h5>
                  <p className="text-[11px] text-slate-400">{sug.slot_time}</p>
                </div>
                <p className="text-[10px] text-teal-400 mt-2">{sug.benefit}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {statusNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs flex items-center justify-between">
          <span>{statusNotice}</span>
          <button onClick={() => setStatusNotice('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Search & Comprehensive Filters Bar */}
      <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-3 shadow-lg">
        <div className="flex flex-col lg:flex-row gap-3">
          
          {/* Search Input with Live Dataset Auto-Suggestions */}
          <div className="relative flex-1">
            <LocationAutocomplete
              value={searchTerm}
              onChange={(val) => setSearchTerm(val)}
              onSelect={(item) => {
                if (!item) return;
                if (item.type === 'station' && item.station_id) {
                  const matched = stations.find((s) => s.station_id === item.station_id);
                  if (matched) setSelectedStation(matched);
                }
              }}
              placeholder={t('search_placeholder')}
              icon={Search}
              iconClassName="text-slate-400"
            />
          </div>

          {/* Quick Filter Selectors */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            
            {/* Connector Dropdown */}
            <select
              value={selectedConnector}
              onChange={(e) => setSelectedConnector(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="">All Connectors</option>
              <option value="CCS-II DC">CCS-II DC (60kW Fast)</option>
              <option value="Type-2 AC">Type-2 AC (22kW)</option>
              <option value="LECCS">LECCS (2W/3W)</option>
              <option value="Bharat DC-001">Bharat DC-001</option>
            </select>

            {/* Vehicle Type */}
            <select
              value={selectedVehicleType}
              onChange={(e) => setSelectedVehicleType(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="">All Vehicle Types</option>
              <option value="4W">4 Wheeler (Car)</option>
              <option value="2W">2 Wheeler</option>
              <option value="3W">3 Wheeler</option>
            </select>

            {/* Amenities */}
            <select
              value={selectedAmenity}
              onChange={(e) => setSelectedAmenity(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="">All Amenities</option>
              <option value="24/7 Security">24/7 Security</option>
              <option value="Restrooms">Restrooms</option>
              <option value="Cafe / Food Court">Cafe / Food Court</option>
              <option value="Covered Parking">Covered Parking</option>
              <option value="Highway Access: NH-44">Highway Access: NH-44</option>
              <option value="Highway Access: NH-65">Highway Access: NH-65</option>
            </select>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="cheapest">Sort: Lowest Tariff (₹/kWh)</option>
              <option value="rating">Sort: Highest Rated (★)</option>
            </select>
          </div>
        </div>

        {/* Quick Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
                activeTab === 'all'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t('all_hubs')} ({stations.length})
            </button>

            <button
              onClick={() => {
                if (!isAuthenticated) openAuthModal('customer');
                else setActiveTab('favourites');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
                activeTab === 'favourites'
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${activeTab === 'favourites' ? 'fill-current' : 'text-rose-400'}`} />
              <span>{t('favourites')} ({favouriteIds.size})</span>
            </button>

            <button
              onClick={() => setAvailableOnly(!availableOnly)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                availableOnly
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500 shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:border-slate-600'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${availableOnly ? 'bg-emerald-400' : 'bg-slate-500'}`} />
              <span>{t('available_only')}</span>
            </button>

            {/* Quick Highway Pills */}
            <button
              onClick={() => setSelectedAmenity(selectedAmenity === 'Highway Access: NH-44' ? '' : 'Highway Access: NH-44')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                selectedAmenity === 'Highway Access: NH-44'
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              NH-44 Express Hubs
            </button>

            <button
              onClick={() => setSelectedAmenity(selectedAmenity === 'Highway Access: NH-65' ? '' : 'Highway Access: NH-65')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                selectedAmenity === 'Highway Access: NH-65'
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              NH-65 Highway Hubs
            </button>
          </div>

          {(searchTerm || selectedConnector || selectedVehicleType || selectedAmenity || availableOnly) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedConnector('');
                setSelectedVehicleType('');
                setSelectedAmenity('');
                setAvailableOnly(false);
              }}
              className="text-xs text-rose-400 hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Split View: Map & Station Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Interactive Leaflet Map (7 cols) */}
        <div className="lg:col-span-7 h-[540px] sticky top-24">
          <StationMap
            stations={displayedStations}
            selectedStation={selectedStation}
            onSelectStation={(st) => setSelectedStation(st)}
          />
        </div>

        {/* Right Column: Station Details & Station Cards (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Detailed Selected Station Spotlight Card */}
          {selectedStation && (
            <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-850 to-slate-900 border-2 border-emerald-500/50 shadow-2xl relative space-y-4">
              
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                      {selectedStation.station_id}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-700 text-slate-300">
                      {selectedStation.operator}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      selectedStation.demand_level === 'High' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {selectedStation.demand_level} Demand
                    </span>
                  </div>
                  <h3 className="font-extrabold text-base text-white mt-1 leading-snug">
                    {selectedStation.station_name}
                  </h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{selectedStation.exact_street_address}, {selectedStation.area} - {selectedStation.pincode}</span>
                  </p>
                </div>

                {/* Favourite Heart */}
                <button
                  onClick={(e) => toggleFavourite(selectedStation.station_id, e)}
                  className={`p-2 rounded-xl border transition-all ${
                    favouriteIds.has(selectedStation.station_id)
                      ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${favouriteIds.has(selectedStation.station_id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Ports & Tariff Grid */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Live Availability</span>
                  <p className={`text-base font-extrabold ${selectedStation.available_ports > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {selectedStation.available_ports || 0} / {selectedStation.total_ports} Open
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Base Tariff</span>
                  <p className="text-base font-extrabold text-white">
                    ₹{selectedStation.tariff_inr_per_kwh} <span className="text-[10px] text-slate-400 font-normal">/kWh</span>
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">User Rating</span>
                  <p className="text-base font-extrabold text-amber-400 flex items-center justify-center gap-1">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span>{selectedStation.avg_rating}</span>
                  </p>
                </div>
              </div>

              {/* Supported Connectors & Vehicles */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('supported_connectors')}:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedStation.connector_types || []).map((conn, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                      ⚡ {conn}
                    </span>
                  ))}
                </div>
              </div>

              {/* Amenities */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('station_amenities')}:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedStation.amenities || []).map((amen, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] border border-slate-700">
                      ✓ {amen}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons: Book Slot / Directions */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  onClick={() => {
                    if (!isAuthenticated) openAuthModal('customer');
                    else setIsBookingOpen(true);
                  }}
                  disabled={selectedStation.available_ports === 0}
                  className={`py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
                    selectedStation.available_ports > 0
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>{selectedStation.available_ports > 0 ? t('book_slot') : 'All Ports Busy'}</span>
                </button>

                {selectedStation.available_ports === 0 ? (
                  <button
                    onClick={() => handleJoinWaitlist(selectedStation.station_id)}
                    className="py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Join Waitlist</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleGetDirections(selectedStation)}
                    className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold text-xs border border-slate-700 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Navigation className="w-4 h-4 text-teal-400" />
                    <span>{t('get_directions')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* List of Other Stations */}
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Matching Stations ({displayedStations.length})
            </span>

            {displayedStations.length === 0 ? (
              <div className="p-8 text-center bg-slate-850 rounded-2xl border border-slate-800">
                <Search className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-400">No charging stations match your active filters.</p>
              </div>
            ) : (
              displayedStations.map(station => {
                const isSelected = selectedStation?.station_id === station.station_id;
                const isAvail = (station.available_ports || 0) > 0;

                return (
                  <div
                    key={station.station_id}
                    onClick={() => setSelectedStation(station)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/60 shadow-md ring-1 ring-emerald-500/40'
                        : 'bg-slate-850 hover:bg-slate-800 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${isAvail ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          <h4 className="font-bold text-xs text-white truncate max-w-[220px]">
                            {station.station_name}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{station.area} • {station.district_or_city}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-black text-emerald-400">₹{station.tariff_inr_per_kwh}/kWh</span>
                        <div className="flex items-center gap-1 text-[10px] text-amber-400 justify-end mt-0.5">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{station.avg_rating}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 mt-2 border-t border-slate-800/80">
                      <span className={isAvail ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                        {station.available_ports || 0}/{station.total_ports} Ports Available
                      </span>
                      <span className="text-slate-500">{station.operating_hours}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

      </div>

      {/* Booking Checkout Modal */}
      {isBookingOpen && selectedStation && (
        <BookingModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          station={selectedStation}
          onBookingSuccess={() => {
            fetchStations();
          }}
        />
      )}

    </div>
  );
};
