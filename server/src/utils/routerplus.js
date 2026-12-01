// RouterPlus is the LLM gateway behind the portal's AI slot recommendations.
// It speaks the OpenAI Chat Completions API, so the official SDK is pointed at
// it by changing only the base URL and the key. The key is read from the
// ROUTERPLUS_API_KEY environment variable and never leaves the server.
// Docs: https://app.routerplus.com/docs/agent-integration
const OpenAI = require('openai');

const BASE_URL = 'https://api.routerplus.com/v1';
// Model ids are copied from the RouterPlus catalogue; gpt-* models are served
// on /v1/chat/completions, which is what the OpenAI SDK calls.
const MODEL = 'gpt-4o-mini';
const MAX_TOKENS = 900;

let client = null;

const apiKey = () => (process.env.ROUTERPLUS_API_KEY || '').trim();

// Without a key the feature falls back to the built-in rule ranking, so the
// portal keeps working before RouterPlus is configured.
const isEnabled = () => apiKey().length > 0;

const getClient = () => {
  if (!isEnabled()) return null;
  if (!client) {
    client = new OpenAI({
      baseURL: BASE_URL,
      apiKey: apiKey(),
      defaultHeaders: { 'X-Title': 'Telangana EV Charge Portal' },
      maxRetries: 2
    });
  }
  return client;
};

const SYSTEM_PROMPT = [
  'You are the charging advisor inside the Telangana EV Charge & Route Slot Booking Portal.',
  'You pick the best charging slots for a driver from a fixed list of candidate stations.',
  'Use only the station ids that appear in the candidate list. Never invent a station, an id, a price or an address.',
  'Answer with a JSON object and nothing else:',
  '{"suggestions":[{"station_id":"...","tag":"...","title":"...","slot_time":"...","benefit":"..."}]}',
  'Return exactly 4 suggestions, each for a different station.',
  'tag: at most 3 words, for example "Cheapest Tonight".',
  'title: at most 5 words.',
  'slot_time: one time window today in 24-hour IST, for example "23:00 - 00:00".',
  'benefit: at most 14 words, quoting the numbers you were given (tariff, open ports, rating).'
].join('\n');

const parseSuggestions = (content) => {
  if (!content) return [];
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start === -1 || end <= start) return [];

  let parsed;
  try {
    parsed = JSON.parse(content.slice(start, end + 1));
  } catch (err) {
    return [];
  }

  const items = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
  return items
    .filter((item) => item && typeof item.station_id === 'string')
    .map((item) => ({
      station_id: item.station_id,
      tag: String(item.tag || 'AI Pick').slice(0, 40),
      title: String(item.title || 'Recommended Slot').slice(0, 60),
      slot_time: String(item.slot_time || 'Next Available Slot').slice(0, 60),
      benefit: String(item.benefit || '').slice(0, 140)
    }));
};

// A human-readable reason for a failed call: RouterPlus reports the kind of
// failure in error_type, and insufficient_quota must never be retried.
const describeError = (err) => {
  const headers = (err && err.headers) || {};
  const body = err && typeof err.error === 'object' && err.error ? err.error : {};
  const errorType = (body.metadata && body.metadata.error_type) || headers['x-tm-error-code'] || 'unknown';
  return {
    errorType,
    status: err && err.status,
    requestId: headers['x-request-id'] || (err && err.request_id) || '-',
    message: (err && err.message) || String(err)
  };
};

const requestSlotRecommendations = async (stations, preferences = {}) => {
  const openai = getClient();
  if (!openai || stations.length === 0) return null;

  const candidates = stations.map((station) => ({
    station_id: station.station_id,
    station: station.station_name,
    area: station.area,
    operator: station.operator,
    connector_types: station.connector_types,
    tariff_inr_per_kwh: station.tariff_inr_per_kwh,
    off_peak_rate: station.off_peak_rate,
    open_ports: station.available_ports,
    rating: Number(station.avg_rating || 0).toFixed(1)
  }));

  const userMessage = JSON.stringify({
    preferences: {
      station_id: preferences.station_id || null,
      vehicle_id: preferences.vehicle_id || null,
      connector_type: preferences.connector_type || null,
      target_kwh: preferences.target_kwh || null
    },
    stations: candidates
  });

  let reply;
  try {
    reply = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      temperature: 0.3,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage }
      ]
    });
  } catch (err) {
    const info = describeError(err);
    if (info.errorType === 'insufficient_quota') {
      console.error('[routerplus] out of quota or spend cap reached, falling back to rule ranking',
        'request-id:', info.requestId, '-', info.message);
    } else {
      console.error('[routerplus] suggestion call failed:', info.errorType, 'status:', info.status,
        'request-id:', info.requestId, '-', info.message);
    }
    return null;
  }

  const cost = reply.usage && reply.usage.cost;
  const requestId = reply._request_id || reply.request_id || '-';
  if (cost !== undefined) {
    console.log('[routerplus] suggestions served by', MODEL, 'cost:', cost, 'request-id:', requestId);
  } else {
    console.log('[routerplus] suggestions served by', MODEL, 'request-id:', requestId);
  }

  const suggestions = parseSuggestions(reply.choices && reply.choices[0] && reply.choices[0].message
    ? reply.choices[0].message.content
    : '');
  return suggestions.length > 0 ? suggestions : null;
};

module.exports = { isEnabled, requestSlotRecommendations, MODEL };
