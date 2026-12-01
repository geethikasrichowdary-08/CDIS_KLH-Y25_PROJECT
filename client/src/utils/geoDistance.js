// Comprehensive Telangana & Hyderabad Geocoding & Road Distance Engine

export const TELANGANA_LOCATIONS = {
  'tank bund': { lat: 17.4239, lng: 78.4738, name: 'Tank Bund, Hyderabad' },
  'hussain sagar': { lat: 17.4239, lng: 78.4738, name: 'Tank Bund / Hussain Sagar' },
  'bachupally': { lat: 17.5323, lng: 78.3678, name: 'Bachupally, Hyderabad' },
  'gachibowli': { lat: 17.4399, lng: 78.3684, name: 'Gachibowli IT Corridor' },
  'hitec city': { lat: 17.4504, lng: 78.3808, name: 'HITEC City Cyber Towers' },
  'cyber towers': { lat: 17.4504, lng: 78.3808, name: 'Cyber Towers, HITEC City' },
  'madhapur': { lat: 17.4334, lng: 78.3867, name: 'Madhapur Mindspace' },
  'kukatpally': { lat: 17.4938, lng: 78.3995, name: 'Kukatpally KPHB' },
  'kphb': { lat: 17.4938, lng: 78.3995, name: 'KPHB Colony, Kukatpally' },
  'miyapur': { lat: 17.4968, lng: 78.3546, name: 'Miyapur Metro Hub' },
  'nizampet': { lat: 17.5186, lng: 78.3831, name: 'Nizampet Crossroads' },
  'pragathi nagar': { lat: 17.514, lng: 78.387, name: 'Pragathi Nagar' },
  'secunderabad': { lat: 17.4399, lng: 78.4983, name: 'Secunderabad Railway Station' },
  'lb nagar': { lat: 17.3457, lng: 78.5522, name: 'LB Nagar Ring Road' },
  'banjara hills': { lat: 17.4165, lng: 78.4482, name: 'Banjara Hills Road No 1' },
  'jubilee hills': { lat: 17.4312, lng: 78.4072, name: 'Jubilee Hills Checkpost' },
  'uppal': { lat: 17.4018, lng: 78.5599, name: 'Uppal Stadium Interchange' },
  'shamshabad': { lat: 17.2403, lng: 78.4294, name: 'Shamshabad RGIA Airport Plaza' },
  'rgia': { lat: 17.2403, lng: 78.4294, name: 'Rajiv Gandhi International Airport' },
  'airport': { lat: 17.2403, lng: 78.4294, name: 'RGIA Shamshabad Airport' },
  'charminar': { lat: 17.3616, lng: 78.4747, name: 'Charminar, Old City' },
  'begumpet': { lat: 17.4447, lng: 78.4664, name: 'Begumpet Airport Plaza' },
  'kompally': { lat: 17.5451, lng: 78.4877, name: 'Kompally NH-44 Oasis' },
  'medchal': { lat: 17.6294, lng: 78.4814, name: 'Medchal Checkpost' },
  'dilsukhnagar': { lat: 17.3688, lng: 78.5247, name: 'Dilsukhnagar Bus Station' },
  'ameerpet': { lat: 17.4375, lng: 78.4482, name: 'Ameerpet Metro Junction' },
  'kondapur': { lat: 17.4699, lng: 78.3578, name: 'Kondapur RTO' },
  'chandanagar': { lat: 17.492, lng: 78.327, name: 'Chandanagar' },
  'patancheru': { lat: 17.5326, lng: 78.2645, name: 'Patancheru Industrial Area' },
  'sangareddy': { lat: 17.6249, lng: 78.0851, name: 'Sangareddy Town' },
  'warangal': { lat: 17.9784, lng: 79.5074, name: 'Warangal Kazipet Junction' },
  'kazipet': { lat: 17.9784, lng: 79.5074, name: 'Kazipet, Warangal' },
  'hanamkonda': { lat: 18.0076, lng: 79.5583, name: 'Hanamkonda' },
  'suryapet': { lat: 17.1439, lng: 79.6239, name: 'Suryapet Highway Food Court (NH-65)' },
  'nalgonda': { lat: 17.0575, lng: 79.2684, name: 'Nalgonda Town' },
  'bhongir': { lat: 17.5156, lng: 78.8886, name: 'Bhongir Fort Town' },
  'karimnagar': { lat: 18.4386, lng: 79.1288, name: 'Karimnagar City' },
  'nizamabad': { lat: 18.6725, lng: 78.0941, name: 'Nizamabad Highway Hub' },
  'khammam': { lat: 17.2473, lng: 80.1514, name: 'Khammam Bus Stand' },
  'mahbubnagar': { lat: 16.7488, lng: 77.9856, name: 'Mahbubnagar Collectorate' },
  'siddipet': { lat: 18.1018, lng: 78.852, name: 'Siddipet Bus Depot' },
  'ramagundam': { lat: 18.7557, lng: 79.5126, name: 'Ramagundam NTPC' },
  'shadnagar': { lat: 17.0683, lng: 78.2045, name: 'Shadnagar NH-44 Toll' },
  'malakpet': { lat: 17.3759, lng: 78.4996, name: 'Malakpet' },
  'santoshnagar': { lat: 17.348, lng: 78.5003, name: 'Santoshnagar' },
  'adilabad': { lat: 19.6641, lng: 78.532, name: 'Adilabad Town' }
};

const HYDERABAD_CENTER = { lat: 17.4399, lng: 78.4482 };

// Find matching coordinates for any text
export const geocodeLocation = (query) => {
  if (!query) return null;
  const clean = String(query).toLowerCase().trim();

  // Raw coordinates typed in: "17.4239, 78.4738"
  const coordMatch = clean.match(/^(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{2,3}\.\d+)$/);
  if (coordMatch) {
    return { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]), name: query };
  }

  // Exact match
  if (TELANGANA_LOCATIONS[clean]) {
    return TELANGANA_LOCATIONS[clean];
  }

  // Longest key contained in the query wins (fixes "tank bund hyderabad")
  const keys = Object.keys(TELANGANA_LOCATIONS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (clean.includes(key)) return TELANGANA_LOCATIONS[key];
  }
  for (const key of keys) {
    if (key.includes(clean) && clean.length > 3) return TELANGANA_LOCATIONS[key];
  }

  // Unrecognised: behave predictably instead of pretending it is central Hyderabad
  return { lat: HYDERABAD_CENTER.lat, lng: HYDERABAD_CENTER.lng, name: query, approximate: true };
};

// Great-circle (straight line) distance in km
export const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Fallback road estimate used only when live routing is unavailable.
// City streets are ~1.22x the straight line; highway corridors ~1.1x.
export const calculateHaversineDistance = (lat1, lon1, lat2, lon2) => {
  const straightLineKm = haversineKm(lat1, lon1, lat2, lon2);
  const roadFactor = straightLineKm < 35 ? 1.22 : 1.1;
  return Math.max(1, Math.round(straightLineKm * roadFactor));
};

// Synchronous estimate (used for instant feedback before live routing resolves)
export const calculateRouteMetrics = (startText, destText) => {
  const startLoc = geocodeLocation(startText);
  const destLoc = geocodeLocation(destText);

  if (!startLoc || !destLoc) {
    return {
      distanceKm: 0,
      durationMin: 0,
      startCoord: HYDERABAD_CENTER,
      destCoord: HYDERABAD_CENTER,
      isLive: false
    };
  }

  const distanceKm = calculateHaversineDistance(startLoc.lat, startLoc.lng, destLoc.lat, destLoc.lng);
  const durationMin = Math.round(distanceKm * 2.1);

  return {
    distanceKm,
    durationMin,
    startCoord: { lat: startLoc.lat, lng: startLoc.lng },
    destCoord: { lat: destLoc.lat, lng: destLoc.lng },
    startName: startLoc.name,
    destName: destLoc.name,
    isLive: false,
    approximate: Boolean(startLoc.approximate || destLoc.approximate)
  };
};

// Real driving route (OSRM public routing engine). Falls back gracefully to
// the local estimate when offline or rate limited.
export const fetchRoadRoute = async (startText, destText, { signal } = {}) => {
  const fallback = calculateRouteMetrics(startText, destText);
  const startLoc = geocodeLocation(startText);
  const destLoc = geocodeLocation(destText);

  if (!startLoc || !destLoc) return fallback;

  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${startLoc.lng},${startLoc.lat};${destLoc.lng},${destLoc.lat}` +
      `?overview=full&geometries=geojson`;

    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error('Routing service unavailable');
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || !Number.isFinite(route.distance)) throw new Error('No route found');

    const geometry = (route.geometry?.coordinates || []).map(([lng, lat]) => ({ lat, lng }));

    return {
      distanceKm: Math.max(1, Math.round(route.distance / 1000)),
      durationMin: Math.round((route.duration || 0) / 60),
      startCoord: { lat: startLoc.lat, lng: startLoc.lng },
      destCoord: { lat: destLoc.lat, lng: destLoc.lng },
      startName: startLoc.name,
      destName: destLoc.name,
      geometry,
      isLive: true,
      approximate: Boolean(startLoc.approximate || destLoc.approximate)
    };
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return fallback;
  }
};
