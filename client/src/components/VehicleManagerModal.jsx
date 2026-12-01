import React, { useState } from 'react';
import { X, Car, Plus, Check, Trash2, BatteryCharging, Gauge, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const VehicleManagerModal = ({ isOpen, onClose }) => {
  const { vehicles, activeVehicle, selectVehicle, refreshUser } = useAuth();

  const [isAdding, setIsAdding] = useState(false);
  const [vehicleName, setVehicleName] = useState('');
  const [vehicleType, setVehicleType] = useState('4W');
  const [batteryCapacity, setBatteryCapacity] = useState('40.5');
  const [maxRange, setMaxRange] = useState('437');
  const [connectorType, setConnectorType] = useState('CCS-II DC');
  const [regNo, setRegNo] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({
          vehicle_name: vehicleName,
          vehicle_type: vehicleType,
          battery_capacity_kwh: batteryCapacity,
          max_range_km: maxRange,
          connector_type: connectorType,
          registration_no: regNo,
          is_default: vehicles.length === 0 ? 1 : 0
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save vehicle');

      await refreshUser();
      setIsAdding(false);
      setVehicleName('');
      setRegNo('');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (v) => {
    try {
      await fetch(`/api/vehicles/${v.id}/default`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}` }
      });
      selectVehicle(v);
      await refreshUser();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this vehicle?')) return;
    try {
      await fetch(`/api/vehicles/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}` }
      });
      await refreshUser();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="bg-slate-850 p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">My EV Garage</h3>
              <p className="text-xs text-slate-400">Add & switch EVs to auto-filter compatible charging ports</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          {/* List of Vehicles */}
          {!isAdding && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Registered Electric Vehicles ({vehicles.length})
                </span>
                <button
                  onClick={() => setIsAdding(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New EV</span>
                </button>
              </div>

              {vehicles.length === 0 ? (
                <div className="p-8 text-center bg-slate-800/40 rounded-xl border border-dashed border-slate-700">
                  <Car className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">No vehicles added yet. Add your EV to filter compatible chargers.</p>
                </div>
              ) : (
                vehicles.map((v) => {
                  const isActive = activeVehicle?.id === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => handleSetDefault(v)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isActive
                          ? 'bg-emerald-500/10 border-emerald-500/50 shadow-md ring-1 ring-emerald-500/30'
                          : 'bg-slate-850/60 border-slate-700/80 hover:bg-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{v.vehicle_name}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 uppercase">
                            {v.vehicle_type}
                          </span>
                          {isActive && (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> Selected Active
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                            {v.battery_capacity_kwh} kWh
                          </span>
                          <span className="flex items-center gap-1">
                            <Gauge className="w-3.5 h-3.5 text-teal-400" />
                            {v.max_range_km} km
                          </span>
                          <span className="flex items-center gap-1">
                            <Zap className="w-3.5 h-3.5 text-amber-400" />
                            {v.connector_type}
                          </span>
                        </div>
                        {v.registration_no && (
                          <p className="text-[11px] text-slate-500 font-mono tracking-wider">{v.registration_no}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {vehicles.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(v.id);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-700/60 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Add New EV Form */}
          {isAdding && (
            <form onSubmit={handleAddVehicle} className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-sm text-white">Add EV Vehicle Specs</span>
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Vehicle Model & Make</label>
                <input
                  type="text"
                  required
                  value={vehicleName}
                  onChange={(e) => setVehicleName(e.target.value)}
                  placeholder="e.g. Tata Nexon EV, MG ZS EV, Ather 450X, Ola S1 Pro"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Vehicle Category</label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="4W">4 Wheeler (Car / SUV)</option>
                    <option value="2W">2 Wheeler (Scooter / Bike)</option>
                    <option value="3W">3 Wheeler (Auto / Cargo)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Connector Gun Type</label>
                  <select
                    value={connectorType}
                    onChange={(e) => setConnectorType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="CCS-II DC">CCS-II DC (Fast Charger)</option>
                    <option value="Type-2 AC">Type-2 AC (Standard / Wallbox)</option>
                    <option value="LECCS">LECCS (Ather / 2W Standard)</option>
                    <option value="Bharat DC-001">Bharat DC-001 (Commercial)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Battery Capacity (kWh)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={batteryCapacity}
                    onChange={(e) => setBatteryCapacity(e.target.value)}
                    placeholder="40.5"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Max Driving Range (km)</label>
                  <input
                    type="number"
                    step="1"
                    required
                    value={maxRange}
                    onChange={(e) => setMaxRange(e.target.value)}
                    placeholder="437"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Registration Plate (Optional)</label>
                <input
                  type="text"
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value)}
                  placeholder="TS 09 EA 2026"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm shadow-md transition-colors mt-2"
              >
                {saving ? 'Adding Vehicle...' : 'Save EV to My Garage'}
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
