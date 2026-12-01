import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  MapPin, 
  ShieldCheck, 
  Plus, 
  Layers, 
  Package, 
  Upload, 
  Check, 
  X,
  FileCheck2,
  DollarSign,
  Activity
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';

export const ServicePersonDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { liveEvent } = useSocket();

  const [station, setStation] = useState(null);
  const [ports, setPorts] = useState([]);
  const [faults, setFaults] = useState([]);
  const [safetyAlerts, setSafetyAlerts] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [spareParts, setSpareParts] = useState([]);

  // Active repair modal
  const [repairFault, setRepairFault] = useState(null);
  const [rootCause, setRootCause] = useState('Connector Gun Damage');
  const [technicianNotes, setTechnicianNotes] = useState('');
  const [repairProofUrl, setRepairProofUrl] = useState('');

  // Maintenance Checklist Modal
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const defaultChecklistItems = [
    { id: 1, title: 'Cable wear and high-voltage insulation resistance check', status: 'Pass', notes: 'No cuts or insulation cracking observed' },
    { id: 2, title: 'Earthing test (Resistance < 2 Ohms on grounding pit)', status: 'Pass', notes: 'Measured 1.2 Ohms on test loop' },
    { id: 3, title: 'Cooling fan ventilation intake & dust filter check', status: 'Pass', notes: 'Cleaned intake dust filter' },
    { id: 4, title: 'Emergency stop push-button physical trip test', status: 'Pass', notes: 'Instantly trips high-voltage contactor in 40ms' },
    { id: 5, title: 'Payment QR dynamic display and sunlight visibility', status: 'Pass', notes: 'Display backlight and contrast verified' },
    { id: 6, title: 'Connector gun latch lock & contact pin cleanliness', status: 'Pass', notes: 'Cleaned with dielectric contact spray' },
    { id: 7, title: 'OCPP 1.6-J Cloud WebSocket heartbeat latency check', status: 'Pass', notes: 'Ping 38ms to central TSREDCO server' },
    { id: 8, title: 'Fire safety equipment & dry chemical extinguisher pressure', status: 'Pass', notes: 'Pressure gauge in green band, certified valid' },
    { id: 9, title: 'CCTV camera lens view & night IR illumination', status: 'Pass', notes: 'Both camera lenses clean, feed live' }
  ];
  const [checklistItems, setChecklistItems] = useState(defaultChecklistItems);
  const [checklistNotes, setChecklistNotes] = useState('Station in prime condition. All high-voltage interlocks functioning normally.');

  // Spare Parts Modal
  const [showSpareModal, setShowSpareModal] = useState(false);
  const [partName, setPartName] = useState('CCS-II DC Heavy Cable & Gun 5m');
  const [partQuantity, setPartQuantity] = useState(1);
  const [partUrgency, setPartUrgency] = useState('High');
  const [partNotes, setPartNotes] = useState('');

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const token = localStorage.getItem('tg_ev_token');
  const assignedStationId = user?.assigned_station_id || 'TG-HYD-001';

  // Load Assigned Station & Ports
  const loadStationData = async () => {
    try {
      const res = await fetch(`/api/stations/${assignedStationId}`);
      if (res.ok) {
        const data = await res.json();
        setStation(data.station);
        setPorts(data.ports || []);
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

  // Load Maintenance Checklists
  const loadChecklists = async () => {
    try {
      const res = await fetch('/api/maintenance/checklists', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setChecklists(data.checklists || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load Spare Parts
  const loadSpareParts = async () => {
    try {
      const res = await fetch('/api/maintenance/spare-parts', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setSpareParts(data.requests || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadStationData();
    loadFaults();
    loadSafetyAlerts();
    loadChecklists();
    loadSpareParts();
  }, [assignedStationId, liveEvent]);

  // Execute Fault Repair
  const handleCompleteRepair = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/faults/${repairFault.id}/repair`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          root_cause: rootCause,
          technician_notes: technicianNotes,
          repair_proof_url: repairProofUrl || 'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?w=400'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message);
      setRepairFault(null);
      await loadFaults();
      await loadStationData();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Accept a repair request dispatched by the admin
  const handleAcceptRepair = async (fault) => {
    try {
      const res = await fetch(`/api/faults/${fault.id}/accept`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(data.message);
      await loadFaults();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Submit Preventive Checklist
  const handleSubmitChecklist = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/maintenance/checklists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          station_id: assignedStationId,
          checklist_type: 'Weekly',
          items: checklistItems,
          overall_result: 'Pass',
          technician_notes: checklistNotes
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage('9-Point Preventive Maintenance Inspection successfully recorded!');
      setShowChecklistModal(false);
      await loadChecklists();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Submit Spare Part Request
  const handleSubmitSparePart = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/maintenance/spare-parts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          station_id: assignedStationId,
          item_name: partName,
          quantity: partQuantity,
          urgency: partUrgency,
          notes: partNotes
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message);
      setShowSpareModal(false);
      await loadSpareParts();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Port Status badge helper
  const getPortBadge = (status) => {
    switch (status) {
      case 'Available':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'Charging':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'Reserved':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'Faulty':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'Under Maintenance':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 relative grid-lines">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
            <Wrench className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">Station Head Operations Hub</h1>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                Assigned Station Ops
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {station ? `${station.station_name} • ${station.station_id}` : 'Assigned EV Station'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSpareModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 font-bold text-xs transition-colors"
          >
            <Package className="w-4 h-4 text-amber-400" />
            <span>Request Spare Parts</span>
          </button>

          <button
            onClick={() => setShowChecklistModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-md transition-colors"
          >
            <FileCheck2 className="w-4 h-4 stroke-[2.5]" />
            <span>Safety Checklist</span>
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

      {/* Incoming repair requests from the admin control room */}
      {faults.filter(f => f.status === 'Open' || f.status === 'In Progress').length > 0 && (
        <div className="ops-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Incoming repair requests</h3>
              <p className="text-[11px] text-slate-400">
                {faults.filter(f => f.status === 'Open').length} awaiting acceptance ·{' '}
                {faults.filter(f => f.status === 'In Progress').length} in progress. Accept a request to notify the admin that work has started.
              </p>
            </div>
          </div>
          <span className="chip chip-live text-amber-300 border-amber-500/40 bg-amber-500/10">SLA active</span>
        </div>
      )}

      {/* Assigned Station Status Bar */}
      {station && (
        <div className="ops-card p-5 rounded-2xl shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Assigned Charging Station</span>
              <h2 className="text-lg font-bold text-white">{station.station_name}</h2>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{station.exact_street_address}, {station.area} - {station.pincode}</span>
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                ● {station.status}
              </span>
              <span className="px-3 py-1 rounded-xl bg-slate-800 text-slate-300 border border-slate-700">
                Operating: {station.operating_hours}
              </span>
            </div>
          </div>

          {/* Live Port Diagnostics Grid */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Live Charging Port Hardware Telemetry ({ports.length} Bays)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {ports.map(port => (
                <div
                  key={port.id}
                  className={`p-3 rounded-xl border text-center space-y-1 transition-all ${getPortBadge(port.status)}`}
                >
                  <span className="text-[10px] font-mono font-bold block">Port #{port.port_number}</span>
                  <p className="text-xs font-black truncate">{port.status}</p>
                  <span className="text-[10px] block opacity-80">{port.connector_type}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Active Fault Alerts & SLA Countdown Section */}
      <div className="p-6 rounded-2xl bg-slate-850 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base text-white">{t('fault_dispatch')}</h3>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
            {faults.filter(f => f.status !== 'Repaired').length} Open / {faults.filter(f => f.status === 'Repaired').length} Repaired
          </span>
        </div>

        <div className="space-y-3">
          {faults.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/60 rounded-xl border border-slate-800 text-slate-400 text-xs">
              <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <span>All charging ports at this station are healthy and operational. Zero open faults.</span>
            </div>
          ) : (
            faults.map(f => {
              const isRepaired = f.status === 'Repaired';
              return (
                <div
                  key={f.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isRepaired
                      ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                      : f.is_overdue
                      ? 'bg-rose-500/10 border-rose-500/60 shadow-lg'
                      : 'bg-slate-900 border-slate-700'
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
                            : f.is_overdue
                            ? 'bg-rose-500 text-white animate-pulse'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}>
                          ● {isRepaired ? 'REPAIRED & OPERATIONAL' : f.is_overdue ? 'SLA OVERDUE' : f.status}
                        </span>
                        <span className="text-xs font-bold text-white">{f.fault_type}</span>
                      </div>

                      <h4 className="font-bold text-sm text-white mt-1">
                        Target: Port #{f.port_number} ({f.connector_type})
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">{f.description}</p>

                      {isRepaired && f.technician_notes && (
                        <div className="mt-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                          <strong>Resolved:</strong> {f.technician_notes} (Root Cause: {f.root_cause})
                        </div>
                      )}
                    </div>

                    <div className="text-right space-y-2">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase">SLA Countdown</span>
                        <div className={`text-base font-black font-mono ${
                          isRepaired ? 'text-emerald-400' : f.is_overdue ? 'text-rose-400' : 'text-amber-400'
                        }`}>
                          {isRepaired ? 'RESOLVED' : `${f.remaining_minutes} Mins Left`}
                        </div>
                      </div>

                      {!isRepaired && f.status === 'Open' && (
                        <button
                          onClick={() => handleAcceptRepair(f)}
                          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-colors flex items-center gap-1.5 ml-auto"
                        >
                          <Clock className="w-4 h-4 stroke-[3]" />
                          <span>Accept repair request</span>
                        </button>
                      )}

                      {!isRepaired && (
                        <button
                          onClick={() => {
                            setRepairFault(f);
                            setRootCause(f.fault_type || 'Connector Gun Damage');
                          }}
                          className={`px-4 py-2 rounded-xl font-black text-xs shadow-md transition-colors flex items-center gap-1.5 ml-auto ${
                            f.status === 'Open'
                              ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                              : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
                          }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>{t('execute_repair')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Split: Preventive Maintenance History & Spare Parts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Preventive Maintenance Log */}
        <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-400" />
              <span>Weekly Safety Checklists</span>
            </h3>
            <button
              onClick={() => setShowChecklistModal(true)}
              className="text-xs text-emerald-400 hover:underline font-semibold"
            >
              + New Checklist
            </button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
            {checklists.map(c => (
              <div key={c.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-emerald-400">{c.id}</span>
                    <span className="font-bold text-white">{c.checklist_type} Safety Audit</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{c.technician_notes}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 uppercase">
                    {c.overall_result}
                  </span>
                  <span className="block text-[10px] text-slate-500 mt-1">
                    {new Date(c.completed_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Spare Parts Requisition */}
        <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-400" />
              <span>Spare Parts Inventory Requisitions</span>
            </h3>
            <button
              onClick={() => setShowSpareModal(true)}
              className="text-xs text-amber-400 hover:underline font-semibold"
            >
              + Request Part
            </button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
            {spareParts.map(sp => (
              <div key={sp.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-400">{sp.id}</span>
                    <span className="font-bold text-white">{sp.item_name} (Qty: {sp.quantity})</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{sp.notes}</p>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    sp.status === 'Approved'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : sp.status === 'Completed'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {sp.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Repair Fault Modal */}
      {repairFault && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">Execute Repair Workflow ({repairFault.id})</h3>
              <button onClick={() => setRepairFault(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCompleteRepair} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Root Cause Category (Required)</label>
                <select
                  required
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Power Grid Outage">Power Grid Outage</option>
                  <option value="Connector Gun Damage">Connector Gun Damage</option>
                  <option value="Network / OCPP Offline">Network / OCPP Offline</option>
                  <option value="Payment QR Issue">Payment QR Issue</option>
                  <option value="Overheating">Overheating</option>
                  <option value="Power Fluctuation">Power Fluctuation</option>
                  <option value="Cable Damage">Cable Damage</option>
                  <option value="Emergency Stop Activation">Emergency Stop Activation</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Technician Diagnostic & Repair Notes</label>
                <textarea
                  rows="3"
                  required
                  value={technicianNotes}
                  onChange={(e) => setTechnicianNotes(e.target.value)}
                  placeholder="Describe parts replaced, resistance readings, and testing performed..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Repair Proof Photo / Document URL</label>
                <input
                  type="text"
                  value={repairProofUrl}
                  onChange={(e) => setRepairProofUrl(e.target.value)}
                  placeholder="https://... photo of repaired terminal"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-md mt-2"
              >
                Mark as Repaired / Operational & Re-enable Port
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 9-Point Safety Checklist Modal */}
      {showChecklistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">9-Point Weekly Safety Inspection Checklist</h3>
              <button onClick={() => setShowChecklistModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitChecklist} className="space-y-3 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {checklistItems.map((item, idx) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">#{idx + 1}. {item.title}</span>
                    <select
                      value={item.status}
                      onChange={(e) => {
                        const copy = [...checklistItems];
                        copy[idx].status = e.target.value;
                        setChecklistItems(copy);
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                        item.status === 'Pass' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                      }`}
                    >
                      <option value="Pass">PASS</option>
                      <option value="Fail">FAIL</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => {
                      const copy = [...checklistItems];
                      copy[idx].notes = e.target.value;
                      setChecklistItems(copy);
                    }}
                    placeholder="Inspection test notes..."
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-[11px] text-slate-300"
                  />
                </div>
              ))}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Overall Inspection Remarks</label>
                <textarea
                  rows="2"
                  value={checklistNotes}
                  onChange={(e) => setChecklistNotes(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs shadow-md mt-2"
              >
                Certify & Record Safety Checklist
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Spare Parts Modal */}
      {showSpareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">Requisition Spare Parts</h3>
              <button onClick={() => setShowSpareModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitSparePart} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Part / Module Name</label>
                <select
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="CCS-II DC Heavy Cable & Gun 5m">CCS-II DC Heavy Cable & Gun 5m</option>
                  <option value="Type-2 Gun 7.4kW/22kW">Type-2 Gun 7.4kW/22kW</option>
                  <option value="RFID / Dynamic QR Module">RFID / Dynamic QR Module</option>
                  <option value="Payment Terminal Display Unit">Payment Terminal Display Unit</option>
                  <option value="60kW Liquid Cooling Radiator Fan">60kW Liquid Cooling Radiator Fan</option>
                  <option value="Schneider 63A 4P MCB Surge Protector">Schneider 63A 4P MCB Surge Protector</option>
                  <option value="Copper Grounding Earthing Kit">Copper Grounding Earthing Kit</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={partQuantity}
                    onChange={(e) => setPartQuantity(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Urgency</label>
                  <select
                    value={partUrgency}
                    onChange={(e) => setPartUrgency(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="Critical">Critical (Halting Station)</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Reason / Notes</label>
                <textarea
                  rows="2"
                  value={partNotes}
                  onChange={(e) => setPartNotes(e.target.value)}
                  placeholder="State port number and reason for replacement..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-md mt-2"
              >
                Submit Spare Parts Request
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
