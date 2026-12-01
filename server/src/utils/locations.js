// Locality coordinates used to fill in latitude / longitude for imported
// station datasets that do not provide coordinates.

const LOCATIONS = {
  'tank bund': { lat: 17.4239, lng: 78.4738 },
  'hussain sagar': { lat: 17.4239, lng: 78.4738 },
  bachupally: { lat: 17.5323, lng: 78.3678 },
  gachibowli: { lat: 17.4399, lng: 78.3684 },
  'hitec city': { lat: 17.4504, lng: 78.3808 },
  'cyber towers': { lat: 17.4504, lng: 78.3808 },
  madhapur: { lat: 17.4334, lng: 78.3867 },
  kukatpally: { lat: 17.4938, lng: 78.3995 },
  kphb: { lat: 17.4938, lng: 78.3995 },
  miyapur: { lat: 17.4968, lng: 78.3546 },
  nizampet: { lat: 17.5186, lng: 78.3831 },
  'pragathi nagar': { lat: 17.514, lng: 78.387 },
  secunderabad: { lat: 17.4399, lng: 78.4983 },
  'lb nagar': { lat: 17.3457, lng: 78.5522 },
  'banjara hills': { lat: 17.4165, lng: 78.4482 },
  'jubilee hills': { lat: 17.4312, lng: 78.4072 },
  uppal: { lat: 17.4018, lng: 78.5599 },
  shamshabad: { lat: 17.2403, lng: 78.4294 },
  rgia: { lat: 17.2403, lng: 78.4294 },
  airport: { lat: 17.2403, lng: 78.4294 },
  charminar: { lat: 17.3616, lng: 78.4747 },
  begumpet: { lat: 17.4447, lng: 78.4664 },
  kompally: { lat: 17.5451, lng: 78.4877 },
  medchal: { lat: 17.6294, lng: 78.4814 },
  dilsukhnagar: { lat: 17.3688, lng: 78.5247 },
  ameerpet: { lat: 17.4375, lng: 78.4482 },
  kondapur: { lat: 17.4699, lng: 78.3578 },
  chandanagar: { lat: 17.492, lng: 78.327 },
  warangal: { lat: 17.9784, lng: 79.5074 },
  kazipet: { lat: 17.9784, lng: 79.5074 },
  hanamkonda: { lat: 18.0076, lng: 79.5583 },
  suryapet: { lat: 17.1439, lng: 79.6239 },
  nalgonda: { lat: 17.0575, lng: 79.2684 },
  karimnagar: { lat: 18.4386, lng: 79.1288 },
  nizamabad: { lat: 18.6725, lng: 78.0941 },
  khammam: { lat: 17.2473, lng: 80.1514 },
  mahbubnagar: { lat: 16.7488, lng: 77.9856 },
  siddipet: { lat: 18.1018, lng: 78.852 },
  ramagundam: { lat: 18.7557, lng: 79.5126 },
  shadnagar: { lat: 17.0683, lng: 78.2045 },
  adilabad: { lat: 19.6641, lng: 78.532 },
  'gandhi nagar': { lat: 17.4156, lng: 78.4834 },
  malakpet: { lat: 17.3759, lng: 78.4996 },
  'santoshnagar': { lat: 17.348, lng: 78.5003 },
  patancheru: { lat: 17.5326, lng: 78.2645 },
  sangareddy: { lat: 17.6249, lng: 78.0851 },
  bhongir: { lat: 17.5156, lng: 78.8886 }
};

const HYDERABAD_CENTER = { lat: 17.4399, lng: 78.4482 };

const isValidTelanganaCoord = (lat, lng) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat > 15.4 &&
  lat < 20.0 &&
  lng > 76.8 &&
  lng < 81.6;

const resolveCoords = (...hints) => {
  const text = hints.filter(Boolean).map((h) => String(h).toLowerCase()).join(' ');
  if (text) {
    const keys = Object.keys(LOCATIONS).sort((a, b) => b.length - a.length);
    for (const key of keys) {
      if (text.includes(key)) return { ...LOCATIONS[key], matched: key };
    }
  }
  if (text.includes('hyderabad')) return { ...HYDERABAD_CENTER, matched: 'hyderabad' };
  return null;
};

module.exports = { LOCATIONS, resolveCoords, isValidTelanganaCoord, HYDERABAD_CENTER };
