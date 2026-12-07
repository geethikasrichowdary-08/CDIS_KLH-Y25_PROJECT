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
  bhongir: { lat: 17.5156, lng: 78.8886 },
  bhuvanagiri: { lat: 17.5089, lng: 78.8832 },
  jagitial: { lat: 18.789, lng: 78.912 },
  jangaon: { lat: 17.7225, lng: 79.154 },
  gadwal: { lat: 15.932, lng: 77.968 },
  kamareddy: { lat: 18.321, lng: 78.342 },
  mancherial: { lat: 18.871, lng: 79.442 },
  narayanpet: { lat: 16.988, lng: 77.715 },
  nirmal: { lat: 19.0965, lng: 78.3435 },
  abids: { lat: 17.3886, lng: 78.4747 },
  adikmet: { lat: 17.4033, lng: 78.5107 },
  attapur: { lat: 17.3691, lng: 78.4352 },
  azamabad: { lat: 17.4065, lng: 78.4965 },
  badangpet: { lat: 17.311, lng: 78.529 },
  bahadurpally: { lat: 17.5834, lng: 78.4359 },
  balanagar: { lat: 17.4656, lng: 78.4428 },
  'basheer bagh': { lat: 17.4015, lng: 78.4765 },
  bowrampet: { lat: 17.558, lng: 78.395 },
  'chanda nagar': { lat: 17.492, lng: 78.328 },
  cherlapally: { lat: 17.4685, lng: 78.6012 },
  chevella: { lat: 17.3053, lng: 78.1355 },
  ecil: { lat: 17.469, lng: 78.5628 },
  erragadda: { lat: 17.4532, lng: 78.4354 },
  'fateh maidan': { lat: 17.3992, lng: 78.4731 },
  'financial district': { lat: 17.4186, lng: 78.3431 },
  'gandi maisamma': { lat: 17.5742, lng: 78.4202 },
  gowlidoddy: { lat: 17.425, lng: 78.329 },
  'gun foundry': { lat: 17.3975, lng: 78.4755 },
  gundlapochampally: { lat: 17.5681, lng: 78.4815 },
  habsiguda: { lat: 17.4201, lng: 78.5419 },
  hafeezpet: { lat: 17.4847, lng: 78.3604 },
  hyderguda: { lat: 17.4005, lng: 78.4812 },
  'indira park': { lat: 17.4128, lng: 78.4845 },
  izzathnagar: { lat: 17.4708, lng: 78.3645 },
  jeedimetla: { lat: 17.5142, lng: 78.458 },
  khairatabad: { lat: 17.4195, lng: 78.479 },
  khajaguda: { lat: 17.418, lng: 78.371 },
  kharmanghat: { lat: 17.3382, lng: 78.5338 },
  kokapet: { lat: 17.392, lng: 78.3232 },
  kothapet: { lat: 17.3685, lng: 78.5352 },
  lakdikapul: { lat: 17.4025, lng: 78.4628 },
  'langar houz': { lat: 17.3845, lng: 78.4185 },
  lingampally: { lat: 17.483, lng: 78.318 },
  madinaguda: { lat: 17.493, lng: 78.3401 },
  mallapur: { lat: 17.4418, lng: 78.575 },
  manikonda: { lat: 17.406, lng: 78.3743 },
  meerpet: { lat: 17.326, lng: 78.526 },
  moghalpura: { lat: 17.3572, lng: 78.477 },
  nacharam: { lat: 17.429, lng: 78.554 },
  nagole: { lat: 17.3769, lng: 78.5599 },
  nallagandla: { lat: 17.4677, lng: 78.3125 },
  nanakramguda: { lat: 17.4175, lng: 78.344 },
  narsingi: { lat: 17.385, lng: 78.3542 },
  'necklace road': { lat: 17.4215, lng: 78.4682 },
  'pedda amberpet': { lat: 17.328, lng: 78.645 },
  peerzadiguda: { lat: 17.405, lng: 78.6 },
  punjagutta: { lat: 17.421, lng: 78.454 },
  ramanthapur: { lat: 17.3936, lng: 78.538 },
  saidabad: { lat: 17.359, lng: 78.508 },
  sainikpuri: { lat: 17.4844, lng: 78.5459 },
  sanathnagar: { lat: 17.4544, lng: 78.4447 },
  shaikpet: { lat: 17.409, lng: 78.399 },
  somajiguda: { lat: 17.4232, lng: 78.4594 },
  turkapally: { lat: 17.6704, lng: 78.5602 },
  yousufguda: { lat: 17.4345, lng: 78.4265 },
  jadcherla: { lat: 16.762, lng: 78.145 },
  miryalaguda: { lat: 16.875, lng: 79.562 },
  narketpalle: { lat: 17.195, lng: 79.198 },
  armoor: { lat: 18.789, lng: 78.289 },
  bhiknoor: { lat: 18.2133, lng: 78.4128 },
  moinabad: { lat: 17.328, lng: 78.275 },
  gandipet: { lat: 17.382, lng: 78.325 },
  mokila: { lat: 17.432, lng: 78.215 },
  kollur: { lat: 17.462, lng: 78.245 },
  rudraram: { lat: 17.553, lng: 78.1835 },
  korutla: { lat: 18.8215, lng: 78.712 },
  parkal: { lat: 18.198, lng: 79.702 },
  jammikunta: { lat: 18.288, lng: 79.472 }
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
