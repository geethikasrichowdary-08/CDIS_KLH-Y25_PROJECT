import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Sparkles, 
  Edit3, 
  Save, 
  Percent, 
  AlertCircle, 
  CheckCircle, 
  Lock, 
  Clock, 
  TrendingUp, 
  Filter,
  Shield,
  Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';

export const GlobalTariffBoard = () => {
  const { user, role } = useAuth();
  const { t } = useLanguage();
  const { liveEvent } = useSocket();

  const [tariffs, setTariffs] = useState([]);
  const [scheduleInfo, setScheduleInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editRowId, setEditRowId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Bulk update states for Admin
  const [bulkPct, setBulkPct] = useState('5');
  const [bulkConnector, setBulkConnector] = useState('All');
  const [bulkOperator, setBulkOperator] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);

  const isAdmin = role === 'admin';
  const isServicePerson = role === 'service_person';

  // Fetch Tariffs
  const fetchTariffs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/tariffs');
      if (res.ok) {
        const data = await res.json();
        setTariffs(data.tariffs || []);
        setScheduleInfo(data.schedule);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTariffs();
  }, [liveEvent]);

  // Handle Edit Click (Admin only)
  const handleStartEdit = (item) => {
    setEditRowId(item.station_id);
    setEditFormData({
      base_rate: item.base_rate,
      ccs2_rate: item.ccs2_rate,
      type2_rate: item.type2_rate,
      leccs_rate: item.leccs_rate,
      bharat_rate: item.bharat_rate,
      peak_rate: item.peak_rate,
      off_peak_rate: item.off_peak_rate,
      idle_fee_per_min: item.idle_fee_per_min
    });
  };

  // Save Single Station Tariff
  const handleSaveStationTariff = async (stationId) => {
    setErrorMsg('');
    setMessage('');
    try {
      const res = await fetch(`/api/tariffs/${stationId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify(editFormData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update tariff');

      setMessage(`Tariff for ${stationId} updated and synchronized across portal.`);
      setEditRowId(null);
      await fetchTariffs();
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Apply Bulk Percentage Tariff Update (Admin)
  const handleApplyBulk = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    try {
      const res = await fetch('/api/tariffs/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({
          percentage_change: parseFloat(bulkPct),
          connector_type: bulkConnector === 'All' ? null : bulkConnector,
          operator: bulkOperator || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to apply bulk update');

      setMessage(data.message);
      setShowBulkModal(false);
      await fetchTariffs();
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Filter tariffs for Service Person (only assigned station)
  const displayedTariffs = isServicePerson && user?.assigned_station_id
    ? tariffs.filter(t => t.station_id === user.assigned_station_id)
    : tariffs;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <DollarSign className="w-7 h-7 text-emerald-400" />
            <span>{t('tariff_board_title')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Standardized electricity per-kWh pricing, time-of-day discounts, and parking idle penalty rules across Telangana.
          </p>
        </div>

        {/* Admin Bulk Actions */}
        {isAdmin && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBulkModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Percent className="w-4 h-4" />
              <span>Apply Bulk Tariff % Update</span>
            </button>
          </div>
        )}
      </div>

      {/* Role permission status banner */}
      <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
        isAdmin 
          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' 
          : 'bg-slate-800/80 border-slate-700 text-slate-300'
      }`}>
        <div className="flex items-center gap-2">
          {isAdmin ? <Shield className="w-4 h-4 text-emerald-400" /> : <Lock className="w-4 h-4 text-slate-400" />}
          <span>
            {isAdmin 
              ? 'Administrator Mode: You have full write permissions to adjust station tariffs, connector rates, and penalty rules.' 
              : isServicePerson
              ? 'Station Head Mode: Displaying read-only tariff details for your assigned station.'
              : 'Customer Mode: Official verified public tariff rates across Telangana. Strictly read-only.'}
          </span>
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
          <AlertCircle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Time-of-Day Tariff Rules Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-teal-500/20 text-teal-400 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">{t('super_offpeak')}</h4>
            <p className="text-teal-400 font-semibold mt-0.5">11:00 PM to 06:00 AM</p>
            <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">
              Up to 25-30% discount applied automatically on all AC and DC chargers during night grid surplus.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">{t('peak_hours_desc')}</h4>
            <p className="text-amber-400 font-semibold mt-0.5">06:00 PM to 10:00 PM</p>
            <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">
              High commercial demand window with surge pricing to optimize station queue availability.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">{t('idle_penalty_desc')}</h4>
            <p className="text-rose-400 font-semibold mt-0.5">15-minute grace period</p>
            <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">
              ₹4 - ₹6/min penalty applied if an unplugged vehicle blocks a charging bay after slot end time.
            </p>
          </div>
        </div>
      </div>

      {/* Main Tariff Table */}
      <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Station ID & Hub</th>
                <th className="py-3 px-4">Base Rate</th>
                <th className="py-3 px-4">CCS-II DC</th>
                <th className="py-3 px-4">Type-2 AC</th>
                <th className="py-3 px-4">LECCS (2W)</th>
                <th className="py-3 px-4">Bharat DC</th>
                <th className="py-3 px-4">Off-Peak (Night)</th>
                <th className="py-3 px-4">Peak Surge</th>
                <th className="py-3 px-4">Idle Penalty</th>
                {isAdmin && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {displayedTariffs.map(st => {
                const isEditing = editRowId === st.station_id;

                return (
                  <tr key={st.station_id} className="hover:bg-slate-800/40 transition-colors">
                    
                    {/* Station Name & Area */}
                    <td className="py-3 px-4">
                      <div>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400">
                          {st.station_id}
                        </span>
                        <h5 className="font-bold text-white text-xs mt-1">{st.station_name}</h5>
                        <p className="text-[11px] text-slate-400">{st.area} • {st.operator}</p>
                      </div>
                    </td>

                    {/* Base Rate */}
                    <td className="py-3 px-4 font-bold text-white">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.base_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, base_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.base_rate}/kWh`
                      )}
                    </td>

                    {/* CCS-II DC */}
                    <td className="py-3 px-4 text-emerald-400 font-semibold">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.ccs2_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, ccs2_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.ccs2_rate}`
                      )}
                    </td>

                    {/* Type-2 AC */}
                    <td className="py-3 px-4 text-teal-300 font-semibold">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.type2_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, type2_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.type2_rate}`
                      )}
                    </td>

                    {/* LECCS */}
                    <td className="py-3 px-4 text-slate-300">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.leccs_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, leccs_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.leccs_rate}`
                      )}
                    </td>

                    {/* Bharat DC */}
                    <td className="py-3 px-4 text-slate-400">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.bharat_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, bharat_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.bharat_rate}`
                      )}
                    </td>

                    {/* Off-Peak */}
                    <td className="py-3 px-4 text-teal-400 font-bold">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.off_peak_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, off_peak_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.off_peak_rate}`
                      )}
                    </td>

                    {/* Peak Rate */}
                    <td className="py-3 px-4 text-amber-400 font-bold">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editFormData.peak_rate}
                          onChange={(e) => setEditFormData({ ...editFormData, peak_rate: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.peak_rate}`
                      )}
                    </td>

                    {/* Idle penalty */}
                    <td className="py-3 px-4 text-rose-400">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.5"
                          value={editFormData.idle_fee_per_min}
                          onChange={(e) => setEditFormData({ ...editFormData, idle_fee_per_min: e.target.value })}
                          className="w-16 bg-slate-800 border border-emerald-500 rounded px-1.5 py-1 text-white"
                        />
                      ) : (
                        `₹${st.idle_fee_per_min}/min`
                      )}
                    </td>

                    {/* Admin Actions */}
                    {isAdmin && (
                      <td className="py-3 px-4 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleSaveStationTariff(st.station_id)}
                              className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-600 flex items-center gap-1"
                            >
                              <Save className="w-3 h-3" /> Save
                            </button>
                            <button
                              onClick={() => setEditRowId(null)}
                              className="px-2 py-1 rounded bg-slate-700 text-slate-300 hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartEdit(st)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 transition-colors"
                            title="Edit Station Tariffs"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Bulk Update Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Percent className="w-5 h-5 text-emerald-400" />
                <span>Bulk Tariff Modification</span>
              </div>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyBulk} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Percentage Change (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={bulkPct}
                    onChange={(e) => setBulkPct(e.target.value)}
                    placeholder="e.g. 5 or -10"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <span className="absolute right-3 top-2 text-slate-400 font-bold">%</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Positive number for increase, negative for discount.</p>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Connector Filter (Optional)</label>
                <select
                  value={bulkConnector}
                  onChange={(e) => setBulkConnector(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="All">All Connectors</option>
                  <option value="CCS-II DC">CCS-II DC Only</option>
                  <option value="Type-2 AC">Type-2 AC Only</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Operator Filter (Optional)</label>
                <select
                  value={bulkOperator}
                  onChange={(e) => setBulkOperator(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">All State Operators</option>
                  <option value="TSSPDCL">TSSPDCL</option>
                  <option value="Tata Power EZ Charge">Tata Power EZ Charge</option>
                  <option value="Jio-bp pulse">Jio-bp pulse</option>
                  <option value="Fortum Charge & Drive">Fortum</option>
                  <option value="Zeon Charging">Zeon Charging</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm shadow-md transition-colors mt-2"
              >
                Apply Bulk Change Now
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
