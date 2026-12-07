import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Activity, 
  BarChart3, 
  MapPin, 
  Wrench, 
  AlertTriangle, 
  FileText, 
  Upload, 
  Download, 
  Bell, 
  Layers, 
  TrendingUp, 
  Users, 
  Plus, 
  CheckCircle, 
  XCircle, 
  Clock, 
  DollarSign, 
  RefreshCw,
  Search,
  Filter,
  Flame,
  Radio,
  Sparkles,
  Database
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';
import { TELANGANA_LOCATIONS } from '../utils/geoDistance';
import { LocationAutocomplete } from '../components/LocationAutocomplete';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { liveEvent } = useSocket();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'heatmap', 'stations', 'csv', 'faults', 'safety', 'ledger', 'audit', 'broadcast'
  const [kpis, setKpis] = useState(null);
  const [heatmapZones, setHeatmapZones] = useState([]);
  const [stations, setStations] = useState([]);
  const [faults, setFaults] = useState([]);
  const [safetyAlerts, setSafetyAlerts] = useState([]);
  const [servicePersons, setServicePersons] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Station creation state
  const [showAddStation, setShowAddStation] = useState(false);
  const [newStation, setNewStation] = useState({
    station_id: 'TG-HYD-' + Math.floor(100 + Math.random() * 900),
    station_name: 'Bachupally Smart EV Bunk',
    district_or_city: 'Hyderabad',
    area: 'Bachupally',
    exact_street_address: 'Near VNR Vignana Jyothi College, Bachupally',
    pincode: '500090',
    latitude: 17.5323,
    longitude: 78.3678,
    operator: 'TSSPDCL',
    total_ports: 6,
    tariff_inr_per_kwh: 19.5,
    operating_hours: '24/7',
    connector_types: ['CCS-II DC', 'Type-2 AC'],
    supported_vehicles: ['2W', '3W', '4W'],
    amenities: ['24/7 Security', 'Restrooms', 'Covered Parking'],
    assigned_service_person_id: ''
  });

  // CSV Import state
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState('');
  const [csvSummary, setCsvSummary] = useState(null);
  const [importedStations, setImportedStations] = useState([]);
  const [csvLoading, setCsvLoading] = useState(false);
  const [dispatchPorts, setDispatchPorts] = useState([]);
  const [adminStationFilter, setAdminStationFilter] = useState('');

  // New Fault Dispatch
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatchStationId, setDispatchStationId] = useState('');
  const [dispatchPortId, setDispatchPortId] = useState('');
  const [dispatchFaultType, setDispatchFaultType] = useState('Connector Gun Damage');
  const [dispatchSeverity, setDispatchSeverity] = useState('High');
  const [dispatchSlaHours, setDispatchSlaHours] = useState('4.0');
  const [dispatchAssignedTo, setDispatchAssignedTo] = useState('');

  const adminTabs = [
    { id: 'overview', label: t('network_kpis'), icon: BarChart3 },
    { id: 'heatmap', label: t('predictive_heatmap'), icon: Flame },
    { id: 'stations', label: t('station_mgmt'), icon: MapPin },
    { id: 'csv', label: t('bulk_import_export'), icon: FileText },
    { id: 'faults', label: t('fault_dispatch'), icon: Wrench },
    { id: 'safety', label: t('safety_alerts'), icon: AlertTriangle },
    { id: 'ledger', label: t('transaction_ledger'), icon: DollarSign },
    { id: 'audit', label: t('audit_logs'), icon: Layers },
    { id: 'broadcast', label: t('broadcast_notifications'), icon: Bell }
  ];

  // Notification Broadcast
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifTarget, setNotifTarget] = useState('all');

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const token = localStorage.getItem('tg_ev_token');

  // Load KPI data
  const loadKpis = async () => {
    try {
      const res = await fetch('/api/admin/kpis', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setKpis(data.kpis);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Heatmap
  const loadHeatmap = async () => {
    try {
      const res = await fetch('/api/admin/heatmap', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setHeatmapZones(data.zones || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Stations
  const loadStations = async () => {
    try {
      const res = await fetch('/api/stations');
      if (res.ok) {
        const data = await res.json();
        setStations(data.stations || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Faults
  const loadFaults = async () => {
    try {
      const res = await fetch('/api/faults', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setFaults(data.faults || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Safety Alerts
  const loadSafetyAlerts = async () => {
    try {
      const res = await fetch('/api/faults/safety-alerts', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setSafetyAlerts(data.alerts || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Analytics
  const loadAnalytics = async () => {
    try {
      const res = await fetch('/api/admin/analytics', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Ledger
  const loadLedger = async () => {
    try {
      const res = await fetch('/api/admin/ledger', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Audit Logs
  const loadAuditLogs = async () => {
    try {
      const res = await fetch('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.logs || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Service Persons
  const loadServicePersons = async () => {
    try {
      const res = await fetch('/api/auth/service-persons', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setServicePersons(data.technicians || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadKpis();
    loadHeatmap();
    loadStations();
    loadFaults();
    loadSafetyAlerts();
    loadAnalytics();
    loadLedger();
    loadAuditLogs();
    loadServicePersons();
  }, [liveEvent]);

  // Create Station
  const handleCreateStation = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/stations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newStation)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(`EV Bunk ${newStation.station_name} (${newStation.station_id}) registered successfully!`);
      setShowAddStation(false);
      await loadStations();
      await loadKpis();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Auto-fill area coordinates when selecting an area preset
  const handleAreaSelect = (areaKey) => {
    const loc = TELANGANA_LOCATIONS[areaKey.toLowerCase()];
    if (loc) {
      setNewStation(prev => ({
        ...prev,
        area: loc.name.split(',')[0],
        station_name: `${loc.name.split(',')[0]} Super Bunk`,
        latitude: loc.lat,
        longitude: loc.lng,
        exact_street_address: `Main Road, ${loc.name}`
      }));
    }
  };

  // Pre-load full 269-station Telangana EV Dataset with 1-click
  const handleLoadTelanganaDataset = async () => {
    setCsvLoading(true);
    setCsvSummary(null);
    try {
      const res = await fetch('/api/admin/import-default-dataset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCsvSummary(data.summary);
      setImportedStations(data.new_stations || []);
      setMessage(data.message);
      await loadStations();
      await loadKpis();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCsvLoading(false);
    }
  };

  // Read a .csv / .txt file chosen by the admin and import it immediately
  const handleCsvFile = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      setCsvFileName(file.name);
      setCsvText(text);
      setCsvSummary(null);
      setCsvLoading(true);
      const res = await fetch('/api/admin/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ csv_text: text })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCsvSummary(data.summary);
      setImportedStations(data.new_stations || []);
      setMessage(data.message);
      await loadStations();
      await loadKpis();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCsvLoading(false);
    }
  };

  // Load the live ports of the station chosen in the dispatch modal
  const loadDispatchPorts = async (stationId) => {
    setDispatchStationId(stationId);
    setDispatchPorts([]);
    setDispatchPortId('');
    if (!stationId) return;
    try {
      const res = await fetch(`/api/stations/${stationId}`);
      const data = await res.json();
      const ports = data.ports || [];
      setDispatchPorts(ports);
      if (ports.length > 0) setDispatchPortId(ports[0].id);
    } catch (err) {
      console.error(err);
    }
  };

  // Dispatch Fault
  const handleDispatchFault = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/faults', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          station_id: dispatchStationId,
          port_id: dispatchPortId,
          fault_type: dispatchFaultType,
          severity: dispatchSeverity,
          sla_hours: dispatchSlaHours,
          assigned_to: dispatchAssignedTo || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(`Fault dispatched with ${dispatchSlaHours}h SLA countdown timer active! Service Person notified.`);
      setShowDispatchModal(false);
      await loadFaults();
      await loadKpis();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Escalate Fault
  const handleEscalateFault = async (faultId) => {
    try {
      const res = await fetch(`/api/faults/${faultId}/escalate`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('Fault escalated to Critical severity.');
        await loadFaults();
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Bulk CSV Upload
  const handleCsvImport = async (e) => {
    e.preventDefault();
    setCsvLoading(true);
    setCsvSummary(null);
    try {
      const res = await fetch('/api/admin/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ csv_text: csvText })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCsvSummary(data.summary);
      setImportedStations(data.new_stations || []);
      setMessage(data.message);
      await loadStations();
      await loadKpis();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCsvLoading(false);
    }
  };

  // Broadcast Notification
  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/notifications/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: notifTitle,
          message: notifMessage,
          role_target: notifTarget,
          type: 'promo'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage('Notification broadcasted to targeted users.');
      setNotifTitle('');
      setNotifMessage('');
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 relative grid-lines">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-emerald-400 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-emerald-500/25">
            <Shield className="w-7 h-7 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">{t('admin_dashboard')}</h1>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                TSREDCO State Command
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live State Ingestion • Real-Time Telemetry • Predictive Heatmap • SLA Fault Dispatch
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDispatchModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md transition-colors"
          >
            <AlertTriangle className="w-4 h-4 stroke-[2.5]" />
            <span>{t('dispatch_fault_btn')}</span>
          </button>

          <button
            onClick={() => setShowAddStation(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-md transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('add_station_btn')}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-500 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Primary KPI Grid (6 Cards) */}
      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Total EV Hubs (Bunks)</span>
            <p className="text-2xl font-black text-white mt-1">{kpis.total_stations}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Operational Ports</span>
            <p className="text-2xl font-black text-emerald-400 mt-1">{kpis.active_ports} / {kpis.total_ports}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Faulty Ports</span>
            <p className="text-2xl font-black text-rose-400 mt-1">{kpis.faulty_ports}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Revenue</span>
            <p className="text-2xl font-black text-white mt-1">₹{kpis.total_revenue.toLocaleString()}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Open SLA Faults</span>
            <p className={`text-2xl font-black mt-1 ${kpis.open_faults > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
              {kpis.open_faults}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Waitlist Queue</span>
            <p className="text-2xl font-black text-teal-400 mt-1">{kpis.waitlist_customers}</p>
          </div>
        </div>
      )}

      <div className="lg:flex lg:gap-6 lg:items-start">

        {/* Command center sidebar (admin-only layout) */}
        <aside className="lg:w-60 lg:shrink-0 mb-5 lg:mb-0 lg:sticky lg:top-24 space-y-3">
          <div className="command-card rounded-2xl p-3.5">
            <div className="flex items-center gap-2 text-xs font-black text-white">
              <Shield className="w-4 h-4 text-sky-400" />
              <span>Command Center</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Statewide operations</p>
            <nav className="mt-3 space-y-1">
              {adminTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[11px] font-semibold text-left transition-all border ${
                      isActive
                        ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/70 border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="command-card rounded-2xl p-3.5 text-[10px] text-slate-400 space-y-1.5">
            <div className="flex items-center justify-between">
              <span>Live faults</span>
              <span className="font-bold text-amber-400">{faults.filter(f => f.status !== 'Repaired').length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Repaired</span>
              <span className="font-bold text-emerald-400">{faults.filter(f => f.status === 'Repaired').length}</span>
            </div>
            <div className="soft-divider my-2" />
            <span className="chip chip-live text-emerald-300 border-emerald-500/30">Realtime connected</span>
          </div>
        </aside>

        <div className="flex-1 min-w-0 space-y-6">

      {/* TAB 1: OVERVIEW & CHARTS */}
      {activeTab === 'overview' && analyticsData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Daily Revenue Chart */}
            <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
              <h3 className="font-bold text-sm text-white flex items-center justify-between">
                <span>Daily Revenue & Bookings Trend (Past 7 Days)</span>
                <span className="text-xs text-emerald-400 font-semibold">₹47,000 Total</span>
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.daily_revenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                    <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="Revenue (₹)" />
                    <Bar dataKey="idle_fee" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Idle Fee (₹)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Connector Usage Distribution */}
            <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
              <h3 className="font-bold text-sm text-white flex items-center justify-between">
                <span>Connector Type Utilization</span>
                <span className="text-xs text-teal-400 font-semibold">60kW DC Fast Charge Dominates</span>
              </h3>
              <div className="h-64 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData.connector_usage}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {analyticsData.connector_usage.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Station-wise Revenue Grid */}
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-white">Top Revenue Generating Charging Hubs</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {analyticsData.station_revenue.map((st, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-between">
                  <div>
                    <h5 className="font-bold text-white truncate max-w-[150px]">{st.station_name}</h5>
                    <p className="text-[11px] text-slate-400">{st.area}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-emerald-400">₹{st.revenue.toLocaleString()}</span>
                    <p className="text-[10px] text-slate-500">{st.bookings_count} Bookings</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HYDERABAD PREDICTIVE OCCUPANCY HEATMAP */}
      {activeTab === 'heatmap' && (
        <div className="p-6 rounded-2xl bg-slate-850 border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500 animate-pulse" />
                <span>{t('predictive_heatmap')}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Calculated dynamically using real-time booking timestamps, incoming reservations, and port occupancy across IT Corridor and Highway corridors.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="w-3 h-3 rounded-full bg-emerald-500" /> Low (&lt;45%)
              </span>
              <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
                <span className="w-3 h-3 rounded-full bg-amber-500" /> Medium (45-70%)
              </span>
              <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
                <span className="w-3 h-3 rounded-full bg-rose-500" /> Surge (&gt;70%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {heatmapZones.map((zone, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border transition-all"
                style={{
                  backgroundColor: `${zone.color}15`,
                  borderColor: `${zone.color}50`
                }}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white">{zone.name}</h4>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase"
                    style={{ backgroundColor: `${zone.color}30`, color: zone.color }}
                  >
                    {zone.demand_tag}
                  </span>
                </div>

                <div className="space-y-2 mt-3 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>Demand Score:</span>
                    <span className="font-mono font-bold" style={{ color: zone.color }}>{zone.demand_score}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${zone.demand_score}%`, backgroundColor: zone.color }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                    <span>Active Ports: {zone.total_ports}</span>
                    <span>Reservations: {zone.active_bookings}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MANAGE STATIONS */}
      {activeTab === 'stations' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Configured EV Bunks & Stations ({stations.length})
              </span>
              <p className="text-xs text-slate-400">All registered charging stations live on the public portal map.</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-64">
                <LocationAutocomplete
                  value={adminStationFilter}
                  onChange={setAdminStationFilter}
                  placeholder="Filter bunks by area, district..."
                  icon={Search}
                  iconClassName="text-slate-400"
                  inputClassName="w-full bg-slate-800 text-white border border-slate-700 rounded-lg pl-9 pr-8 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={handleLoadTelanganaDataset}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+ Sync 269 Telangana Stations</span>
              </button>

              <button
                onClick={() => setShowAddStation(true)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs transition-colors"
              >
                + Register New Bunk
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stations
              .filter((st) => {
                const q = adminStationFilter.trim().toLowerCase();
                if (!q) return true;
                return `${st.station_id} ${st.station_name} ${st.area} ${st.district_or_city} ${st.pincode} ${st.operator}`
                  .toLowerCase()
                  .includes(q);
              })
              .map(st => (
              <div key={st.station_id} className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400">
                      {st.station_id}
                    </span>
                    <h4 className="font-bold text-sm text-white mt-1">{st.station_name}</h4>
                    <p className="text-xs text-slate-400">{st.area} • {st.operator}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    st.status === 'Operational' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                  }`}>
                    {st.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 pt-2 border-t border-slate-800">
                  <div>
                    <span>Total Ports:</span>
                    <span className="block font-bold text-white">{st.total_ports} Ports</span>
                  </div>
                  <div>
                    <span>Base Tariff:</span>
                    <span className="block font-bold text-emerald-400">₹{st.tariff_inr_per_kwh}/kWh</span>
                  </div>
                </div>

                <div className="pt-2 text-xs flex justify-between items-center text-slate-500 border-t border-slate-800">
                  <span>Assigned: <strong className="text-slate-300">{st.service_person_name || 'Unassigned'}</strong></span>
                  <button
                    onClick={() => {
                      setDispatchStationId(st.station_id);
                      setDispatchPortId(`${st.station_id}-P1`);
                      setShowDispatchModal(true);
                    }}
                    className="text-amber-400 hover:underline font-semibold"
                  >
                    Dispatch Fault
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CSV BULK IMPORT / EXPORT (EASY DATASET INGESTION) */}
      {activeTab === 'csv' && (
        <div className="p-6 rounded-2xl bg-slate-850 border border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-base text-white">Import Custom EV Station Dataset</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Paste your custom dataset lines or upload CSV. Newly imported stations immediately appear on the map and customer search!
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadTelanganaDataset}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-slate-950 font-black text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>1-Click Sync 269 Telangana Bunks</span>
              </button>
              <a
                href="/api/admin/csv/template/blank"
                download
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" /> Blank Template
              </a>
              <a
                href="/api/admin/export-csv/stations"
                download
                className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export Stations
              </a>
            </div>
          </div>

          {/* File upload */}
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleCsvFile(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-slate-700 hover:border-emerald-500/70 bg-slate-900/60 cursor-pointer transition-colors text-center"
          >
            <Upload className="w-6 h-6 text-emerald-400" />
            <span className="text-xs font-bold text-white">
              {csvLoading ? 'Importing dataset…' : 'Drop your CSV file here or click to upload'}
            </span>
            <span className="text-[10px] text-slate-400">
              {csvFileName || '.csv, .txt — headers like station_name, area, city, latitude, longitude, ports, tariff'}
            </span>
            <input
              type="file"
              accept=".csv,text/csv,.txt"
              className="hidden"
              onChange={(e) => handleCsvFile(e.target.files?.[0])}
            />
          </label>

          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400">
            <strong className="text-slate-200">Accepted columns (any order):</strong> station_id, station_name, area, district_or_city, exact_street_address, pincode, latitude, longitude, operator, connector_types, supported_vehicles, operating_hours, total_ports, tariff_inr_per_kwh, amenities, status.
            Missing coordinates are placed automatically from the area name.
          </div>

          {/* CSV Input Form */}
          <form onSubmit={handleCsvImport} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-bold mb-1">
                Or paste the dataset (comma, semicolon or tab separated)
              </label>
              <textarea
                rows="8"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={`station_id,station_name,district_or_city,area,exact_street_address,pincode,latitude,longitude,operator,total_ports,tariff_inr_per_kwh\nTG-BUN-201,Bachupally Green Supercharger,Hyderabad,Bachupally,Near VNR College Bachupally,500090,17.5323,78.3678,TSSPDCL,6,19.5\nTG-BUN-202,Tank Bund Lake Express Bunk,Hyderabad,Tank Bund,Necklace Road Lake View,500080,17.4239,78.4738,Tata Power,8,20.0`}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-mono text-[11px] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={csvLoading || !csvText}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{csvLoading ? 'Ingesting into Database...' : 'Ingest Dataset & Show on Portal Map'}</span>
            </button>
          </form>

          {/* Validation Summary */}
          {csvSummary && (
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-300">Dataset Ingestion Results:</h4>
              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="p-2 rounded bg-slate-800">
                  <span className="text-slate-400">Total Rows:</span>
                  <p className="font-bold text-white">{csvSummary.total_rows}</p>
                </div>
                <div className="p-2 rounded bg-emerald-500/10 text-emerald-400">
                  <span>Successfully Added:</span>
                  <p className="font-bold text-emerald-400">{csvSummary.successful_imports}</p>
                </div>
                <div className="p-2 rounded bg-rose-500/10 text-rose-400">
                  <span>Failed Rows:</span>
                  <p className="font-bold text-rose-400">{csvSummary.failed_rows}</p>
                </div>
              </div>

              {csvSummary.errors?.length > 0 && (
                <div className="space-y-1">
                  {csvSummary.errors.slice(0, 6).map((e, idx) => (
                    <p key={idx} className="text-[10px] text-rose-300">Row {e.row_index}: {e.reason}</p>
                  ))}
                </div>
              )}
              {csvSummary.warnings?.length > 0 && (
                <div className="space-y-1">
                  {csvSummary.warnings.slice(0, 4).map((w, idx) => (
                    <p key={idx} className="text-[10px] text-amber-300">Row {w.row_index}: {w.reason}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Imported bunks preview — proves the dataset is live on the portal */}
          {importedStations.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-300">
                  Newly added bunks ({importedStations.length})
                </h4>
                <button
                  onClick={() => setActiveTab('stations')}
                  className="text-[11px] font-bold text-emerald-400 hover:underline"
                >
                  Show all bunks →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {importedStations.map((st) => (
                  <div key={st.station_id} className="p-3.5 rounded-xl bg-slate-900 border border-emerald-500/30 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-emerald-400">{st.station_id}</span>
                      <span className="text-[10px] text-slate-500">{st.ports} ports</span>
                    </div>
                    <h5 className="font-bold text-xs text-white truncate">{st.station_name}</h5>
                    <p className="text-[10px] text-slate-400">{st.area}, {st.city}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {st.latitude?.toFixed?.(4)}, {st.longitude?.toFixed?.(4)}
                      </span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${st.latitude},${st.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-bold text-teal-400 hover:underline"
                      >
                        Map
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FAULTS & SLA REPAIR TIMERS (SHOWS OPEN & REPAIRED STATUS CLEARLY) */}
      {activeTab === 'faults' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Statewide Fault Dispatch & SLA Monitor ({faults.length})
              </span>
              <p className="text-xs text-slate-400">
                Track open faults, SLA countdown timers, and verify technician repairs.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={loadFaults}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs"
              >
                Refresh
              </button>
              <button
                onClick={() => setShowDispatchModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md"
              >
                + Dispatch Fault
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {faults.map(f => {
              const isOverdue = f.is_overdue;
              const isRepaired = f.status === 'Repaired';

              return (
                <div
                  key={f.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    isRepaired
                      ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                      : isOverdue
                      ? 'bg-rose-500/10 border-rose-500/60 shadow-lg ring-1 ring-rose-500/40'
                      : 'bg-slate-850 border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-white">
                          {f.id}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          isRepaired
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : isOverdue
                            ? 'bg-rose-500 text-white animate-pulse'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}>
                          ● {isRepaired ? 'REPAIRED & OPERATIONAL' : isOverdue ? 'SLA OVERDUE' : f.status}
                        </span>
                        <span className="text-xs text-slate-300 font-semibold">{f.fault_type}</span>
                      </div>

                      <h4 className="font-bold text-sm text-white mt-1">
                        {f.station_name} • Port #{f.port_number} ({f.connector_type})
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">{f.description}</p>
                      
                      {isRepaired && f.technician_notes && (
                        <div className="mt-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                          <strong>Technician Repair Report:</strong> {f.technician_notes} (Root Cause: {f.root_cause})
                        </div>
                      )}
                    </div>

                    {/* SLA Timer Indicator */}
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase">SLA Target ({f.sla_hours}h)</span>
                      <div className={`text-base font-black font-mono ${
                        isRepaired ? 'text-emerald-400' : isOverdue ? 'text-rose-400' : 'text-amber-400'
                      }`}>
                        {isRepaired ? 'RESOLVED' : `${f.remaining_minutes} Mins Left`}
                      </div>
                      {isOverdue && !isRepaired && (
                        <button
                          onClick={() => handleEscalateFault(f.id)}
                          className="mt-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] uppercase"
                        >
                          Escalate Critical
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-3 mt-3 border-t border-slate-800">
                    <span>Assigned Lead: <strong className="text-white">{f.assigned_technician_name || 'Station Head'}</strong></span>
                    <span>Reported: {new Date(f.reported_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: SAFETY TELEMETRY ALERTS */}
      {activeTab === 'safety' && (
        <div className="space-y-4">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Critical Station Safety Telemetry ({safetyAlerts.length})
          </span>

          <div className="space-y-3">
            {safetyAlerts.map(alert => (
              <div
                key={alert.id}
                className={`p-4 rounded-2xl border ${
                  alert.severity === 'Critical'
                    ? 'bg-rose-500/10 border-rose-500/50'
                    : 'bg-slate-850 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400">{alert.id}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        alert.severity === 'Critical' ? 'bg-rose-500 text-white' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {alert.severity} Severity
                      </span>
                      <span className="text-xs font-bold text-white">{alert.alert_type}</span>
                    </div>

                    <h4 className="font-bold text-xs text-white mt-1">{alert.station_name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{alert.description}</p>
                    <p className="text-[11px] text-teal-400 mt-1">Recommended: {alert.recommended_action}</p>
                  </div>

                  <span className="text-[10px] text-slate-500">
                    {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: TRANSACTION LEDGER */}
      {activeTab === 'ledger' && (
        <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">Filterable EV Transaction Ledger</h3>
            <a
              href="/api/admin/export-csv/bookings"
              download
              className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs"
            >
              Export CSV
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Booking ID</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Station</th>
                  <th className="py-2.5 px-3">Date & Slot</th>
                  <th className="py-2.5 px-3">Energy (kWh)</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {transactions.map(tx => (
                  <tr key={tx.booking_id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">{tx.booking_id}</td>
                    <td className="py-2.5 px-3">{tx.customer_name}</td>
                    <td className="py-2.5 px-3 text-white font-medium">{tx.station_name}</td>
                    <td className="py-2.5 px-3 text-slate-400">{tx.booking_date} {tx.start_time}</td>
                    <td className="py-2.5 px-3 font-mono">{tx.estimated_kwh} kWh</td>
                    <td className="py-2.5 px-3 font-bold text-white">₹{tx.total_amount}</td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold uppercase">
                        {tx.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white">Government & Operations Audit Logs</h3>
          <div className="divide-y divide-slate-800 max-h-[500px] overflow-y-auto pr-2 text-xs">
            {auditLogs.map(log => (
              <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {log.action}
                    </span>
                    <span className="font-bold text-white">{log.user_name}</span>
                    <span className="text-[10px] text-slate-500 uppercase">({log.user_role})</span>
                  </div>
                  <p className="text-slate-400">
                    Affected: <strong className="text-slate-300">{log.affected_record_type} ({log.affected_record_id})</strong>
                  </p>
                  {log.new_value && (
                    <p className="text-[11px] font-mono text-emerald-400 truncate max-w-xl">{log.new_value}</p>
                  )}
                </div>
                <div className="text-right text-[10px] text-slate-500">
                  <span>{new Date(log.created_at).toLocaleString()}</span>
                  <span className="block text-slate-600 font-mono">{log.ip_address}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: BROADCAST NOTIFICATIONS */}
      {activeTab === 'broadcast' && (
        <div className="p-6 rounded-2xl bg-slate-850 border border-slate-800 max-w-lg space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>Send Broadcast Push / In-App Notification</span>
          </h3>

          <form onSubmit={handleBroadcast} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Target Audience</label>
              <select
                value={notifTarget}
                onChange={(e) => setNotifTarget(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All Registered EV Drivers & Staff</option>
                <option value="customer">All Customers Only</option>
                <option value="service_person">All Station Heads & Technicians</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Notification Title</label>
              <input
                type="text"
                required
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="e.g. New Super Off-Peak Discount Active!"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Message Content</label>
              <textarea
                rows="3"
                required
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Enter alert message details..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
            >
              Broadcast Notification Now
            </button>
          </form>
        </div>
      )}

        </div>
      </div>

      {/* Add Station Modal */}
      {showAddStation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">Register New EV Bunk (Charging Station)</h3>
              <button onClick={() => setShowAddStation(false)} className="text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Area Location Presets */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Auto-Fill Location Preset:</label>
              <div className="flex flex-wrap gap-1.5">
                {['Bachupally', 'Tank Bund', 'Medchal', 'Miyapur', 'Karimnagar', 'Nizamabad'].map(loc => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleAreaSelect(loc)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[11px] font-semibold border border-slate-700"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateStation} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Station ID</label>
                  <input
                    type="text"
                    required
                    value={newStation.station_id}
                    onChange={(e) => setNewStation({ ...newStation, station_id: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Operator Brand</label>
                  <input
                    type="text"
                    required
                    value={newStation.operator}
                    onChange={(e) => setNewStation({ ...newStation, operator: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Station / Bunk Name</label>
                <input
                  type="text"
                  required
                  value={newStation.station_name}
                  onChange={(e) => setNewStation({ ...newStation, station_name: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">District / City</label>
                  <input
                    type="text"
                    required
                    value={newStation.district_or_city}
                    onChange={(e) => setNewStation({ ...newStation, district_or_city: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Area / Locality</label>
                  <input
                    type="text"
                    required
                    value={newStation.area}
                    onChange={(e) => setNewStation({ ...newStation, area: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newStation.latitude}
                    onChange={(e) => setNewStation({ ...newStation, latitude: parseFloat(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newStation.longitude}
                    onChange={(e) => setNewStation({ ...newStation, longitude: parseFloat(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Connector types</label>
                <div className="flex flex-wrap gap-1.5">
                  {['CCS-II DC', 'Type-2 AC', 'LECCS', 'Bharat DC-001'].map((conn) => {
                    const active = newStation.connector_types.includes(conn);
                    return (
                      <button
                        key={conn}
                        type="button"
                        onClick={() =>
                          setNewStation({
                            ...newStation,
                            connector_types: active
                              ? newStation.connector_types.filter((c) => c !== conn)
                              : [...newStation.connector_types, conn]
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {conn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Supported vehicles</label>
                  <div className="flex gap-1.5">
                    {['2W', '3W', '4W'].map((veh) => {
                      const active = newStation.supported_vehicles.includes(veh);
                      return (
                        <button
                          key={veh}
                          type="button"
                          onClick={() =>
                            setNewStation({
                              ...newStation,
                              supported_vehicles: active
                                ? newStation.supported_vehicles.filter((v) => v !== veh)
                                : [...newStation.supported_vehicles, veh]
                            })
                          }
                          className={`flex-1 py-1 rounded-lg text-[11px] font-bold border ${
                            active
                              ? 'bg-teal-500/20 border-teal-500 text-teal-300'
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                          }`}
                        >
                          {veh}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Station head</label>
                  <select
                    value={newStation.assigned_service_person_id}
                    onChange={(e) => setNewStation({ ...newStation, assigned_service_person_id: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="">Unassigned</option>
                    {servicePersons.map((sp) => (
                      <option key={sp.id} value={sp.id}>{sp.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Total Charging Ports</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newStation.total_ports}
                    onChange={(e) => setNewStation({ ...newStation, total_ports: parseInt(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Base Tariff (₹/kWh)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newStation.tariff_inr_per_kwh}
                    onChange={(e) => setNewStation({ ...newStation, tariff_inr_per_kwh: parseFloat(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStation(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black shadow-md"
                >
                  Add Bunk to Portal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispatch Fault Modal */}
      {showDispatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Dispatch Fault & Start SLA Repair Timer</span>
            </h3>

            <form onSubmit={handleDispatchFault} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Select EV Station</label>
                <select
                  required
                  value={dispatchStationId}
                  onChange={(e) => loadDispatchPorts(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="">Select Station...</option>
                  {stations.map(st => (
                    <option key={st.station_id} value={st.station_id}>
                      {st.station_id} - {st.station_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Charging port</label>
                <select
                  required
                  value={dispatchPortId}
                  onChange={(e) => setDispatchPortId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="">
                    {dispatchStationId ? (dispatchPorts.length ? 'Select port...' : 'Loading ports…') : 'Select a station first'}
                  </option>
                  {dispatchPorts.map((port) => (
                    <option key={port.id} value={port.id}>
                      Port #{port.port_number} • {port.connector_type} • {port.status}
                    </option>
                  ))}
                </select>
                {dispatchStationId && dispatchPorts.length === 0 && (
                  <p className="text-[10px] text-amber-400 mt-1">
                    No ports found for this station. Import or add the bunk again with at least one port.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Fault Type</label>
                <select
                  value={dispatchFaultType}
                  onChange={(e) => setDispatchFaultType(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Connector Gun Damage">Connector Gun Damage</option>
                  <option value="Power Grid Outage">Power Grid Outage</option>
                  <option value="Network / OCPP Offline">Network / OCPP Offline</option>
                  <option value="Payment QR Issue">Payment QR Issue</option>
                  <option value="Overheating">Overheating</option>
                  <option value="Power Fluctuation">Power Fluctuation</option>
                  <option value="Cable Damage">Cable Damage</option>
                  <option value="Emergency Stop Activation">Emergency Stop Activation</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Severity</label>
                  <select
                    value={dispatchSeverity}
                    onChange={(e) => setDispatchSeverity(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="Critical">Critical (P1)</option>
                    <option value="High">High (P2)</option>
                    <option value="Medium">Medium (P3)</option>
                    <option value="Low">Low (P4)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">SLA Target (Hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={dispatchSlaHours}
                    onChange={(e) => setDispatchSlaHours(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Assign Station Head / Field Engineer</label>
                <select
                  value={dispatchAssignedTo}
                  onChange={(e) => setDispatchAssignedTo(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="">Auto-assign station technician</option>
                  {servicePersons.map(sp => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} ({sp.mobile})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDispatchModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold"
                >
                  Dispatch SLA Timer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
