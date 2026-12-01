import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export const StationMap = ({ stations = [], selectedStation, onSelectStation, routePoints = [] }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routePolylineRef = useRef(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Hyderabad center: 17.4399, 78.4482
      const map = L.map(mapContainerRef.current, {
        center: [17.4399, 78.4482],
        zoom: 11,
        zoomControl: true
      });

      // Dark / Clean OpenStreetMap tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      // Cleanup if needed
    };
  }, []);

  // Update Markers when stations change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    stations.forEach(station => {
      const isAvailable = (station.available_ports || 0) > 0;
      const isSelected = selectedStation?.station_id === station.station_id;

      // Color code by availability and demand
      let pinColor = '#10b981'; // emerald green
      if (station.available_ports === 0) pinColor = '#ef4444'; // red full
      else if (station.demand_level === 'High') pinColor = '#f59e0b'; // amber high demand

      const customIcon = L.divIcon({
        className: 'custom-station-pin',
        html: `
          <div style="
            background: ${isSelected ? '#ffffff' : pinColor};
            color: ${isSelected ? '#0f172a' : '#ffffff'};
            width: ${isSelected ? '36px' : '30px'};
            height: ${isSelected ? '36px' : '30px'};
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid ${isSelected ? '#10b981' : '#ffffff'};
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            font-size: 13px;
            font-weight: 800;
            transition: all 0.2s ease;
          ">
            ⚡
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([station.latitude, station.longitude], { icon: customIcon });

      marker.on('click', () => {
        onSelectStation(station);
      });

      // Tooltip
      marker.bindTooltip(`
        <div style="font-family: inherit; font-size: 12px; padding: 2px;">
          <strong>${station.station_name}</strong><br/>
          <span style="color: ${isAvailable ? '#059669' : '#dc2626'}">
            ● ${station.available_ports || 0}/${station.total_ports || 0} Ports Available
          </span><br/>
          ₹${station.tariff_inr_per_kwh}/kWh
        </div>
      `, { direction: 'top', offset: [0, -10] });

      markersLayerRef.current.addLayer(marker);
    });

    // If a station is selected, pan to it
    if (selectedStation && mapInstanceRef.current) {
      mapInstanceRef.current.setView([selectedStation.latitude, selectedStation.longitude], 14, {
        animate: true
      });
    }
  }, [stations, selectedStation]);

  // Handle Route Polylines
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (routePolylineRef.current) {
      mapInstanceRef.current.removeLayer(routePolylineRef.current);
      routePolylineRef.current = null;
    }

    if (routePoints && routePoints.length >= 2) {
      const latlngs = routePoints.map(p => [p.lat, p.lng]);
      const polyline = L.polyline(latlngs, {
        color: '#10b981',
        weight: 5,
        opacity: 0.85,
        dashArray: '8, 8'
      }).addTo(mapInstanceRef.current);

      mapInstanceRef.current.fitBounds(polyline.getBounds(), { padding: [40, 40] });
      routePolylineRef.current = polyline;
    }
  }, [routePoints]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-700 shadow-inner">
      <div ref={mapContainerRef} className="w-full h-full min-h-[420px]" />

      {/* Map Legend */}
      <div className="absolute bottom-3 left-3 z-[1000] bg-slate-900/90 backdrop-blur-md border border-slate-700/80 px-3 py-2 rounded-xl text-[11px] text-slate-300 shadow-lg flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High Demand
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Full / Busy
        </span>
      </div>
    </div>
  );
};
