import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Zap, Compass, X, Search } from 'lucide-react';
import { TELANGANA_LOCATIONS } from '../utils/geoDistance';
import { useSocket } from '../context/SocketContext';

// Shared in-memory cache so navigating between tabs keeps suggestions instant
let cachedDatasetLocations = null;
let cachedAt = 0;

export const useDatasetLocations = () => {
  const { liveEvent } = useSocket();
  const [locations, setLocations] = useState(cachedDatasetLocations || []);
  const [totalStations, setTotalStations] = useState(0);

  useEffect(() => {
    let active = true;
    const shouldInvalidate = Boolean(liveEvent) || Date.now() - cachedAt > 30000;

    if (cachedDatasetLocations && !shouldInvalidate) {
      setLocations(cachedDatasetLocations);
      return;
    }

    fetch('/api/stations/locations')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const combined = [
          ...(data.areas || []),
          ...(data.districts || []),
          ...(data.stations || [])
        ];
        cachedDatasetLocations = combined;
        cachedAt = Date.now();
        setLocations(combined);
        setTotalStations(data.total_stations || (data.stations || []).length);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [liveEvent]);

  return { locations, totalStations };
};

export const LocationAutocomplete = ({
  value,
  onChange,
  onSelect,
  placeholder = 'Type area, district, pincode, or station...',
  icon: Icon = MapPin,
  iconClassName = 'text-emerald-400',
  inputClassName = '',
  locationsProp = null,
  includeStations = true,
  maxItems = 10
}) => {
  const { locations: hookLocations } = useDatasetLocations();
  const datasetLocations = locationsProp || hookLocations;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);

  // Merge live dataset locations with static Telangana landmarks (deduped by lowercase label)
  const allSuggestions = useMemo(() => {
    const seen = new Set();
    const list = [];

    for (const item of datasetLocations) {
      if (!includeStations && item.type === 'station') continue;
      const key = `${item.type}:${String(item.label || '').toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }

    for (const [key, loc] of Object.entries(TELANGANA_LOCATIONS)) {
      const label = loc.name;
      const dedupKey = `area:${label.toLowerCase()}`;
      const shortKey = `area:${key.toLowerCase()}`;
      if (seen.has(dedupKey) || seen.has(shortKey)) continue;
      seen.add(dedupKey);
      list.push({
        type: 'landmark',
        label,
        subtitle: 'Telangana Route Landmark',
        searchValue: label.split(',')[0],
        lat: loc.lat,
        lng: loc.lng
      });
    }

    return list;
  }, [datasetLocations, includeStations]);

  const filtered = useMemo(() => {
    const q = String(value || '').trim().toLowerCase();
    if (!q) {
      // Show popular areas & districts first when focused with empty input
      return allSuggestions
        .filter((item) => item.type === 'area' || item.type === 'district')
        .slice(0, maxItems);
    }

    const scored = [];
    for (const item of allSuggestions) {
      const labelLower = String(item.label || '').toLowerCase();
      const haystack = `${labelLower} ${item.subtitle || ''} ${item.pincode || ''} ${item.address || ''} ${item.station_id || ''}`.toLowerCase();
      if (!haystack.includes(q)) continue;

      let score = 0;
      if (labelLower === q) score += 100;
      else if (labelLower.startsWith(q)) score += 60;
      else if (haystack.startsWith(q)) score += 40;
      else score += 15;

      // Prefer areas and districts slightly above individual station names on broad queries
      if (item.type === 'area') score += 12;
      else if (item.type === 'district') score += 10;
      else if (item.type === 'landmark') score += 5;

      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxItems).map((s) => s.item);
  }, [value, allSuggestions, maxItems]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const pickItem = (item) => {
    const nextValue = item.searchValue || item.label;
    onChange(nextValue);
    if (onSelect) onSelect(item);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (!open || filtered.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      pickItem(filtered[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const typeBadge = (type) => {
    if (type === 'district') return { label: 'District', cls: 'bg-teal-500/20 text-teal-300 border-teal-500/30', IconComp: Compass };
    if (type === 'station') return { label: 'Station', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30', IconComp: Zap };
    return { label: 'Area', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', IconComp: MapPin };
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <Icon className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${iconClassName}`} />
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className={
          inputClassName ||
          'w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-500'
        }
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            if (onSelect) onSelect(null);
            setOpen(true);
          }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          aria-label="Clear location"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {open && filtered.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 z-[1200] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
          <div className="px-3 py-1.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-bold">
            <span className="flex items-center gap-1.5">
              <Search className="w-3 h-3 text-emerald-400" />
              Location Suggestions ({filtered.length})
            </span>
            <span>Telangana Dataset</span>
          </div>
          {filtered.map((item, idx) => {
            const { label: badgeLabel, cls, IconComp } = typeBadge(item.type);
            const isHighlighted = idx === activeIndex;
            return (
              <button
                key={`${item.type}-${item.station_id || item.label}-${idx}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pickItem(item);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 border-b border-slate-800/70 last:border-b-0 transition-colors ${
                  isHighlighted ? 'bg-emerald-500/15' : 'hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${cls}`}>
                    <IconComp className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{item.label}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.type === 'station' && item.tariff_inr_per_kwh && (
                    <span className="text-[10px] font-bold text-emerald-400">
                      ₹{item.tariff_inr_per_kwh}/kWh
                    </span>
                  )}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cls}`}>
                    {badgeLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
