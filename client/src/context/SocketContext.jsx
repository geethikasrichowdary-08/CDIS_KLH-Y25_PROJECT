import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [liveEvent, setLiveEvent] = useState(null);

  useEffect(() => {
    const s = io('/', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5
    });

    s.on('connect', () => {
      // console.log('Connected to real-time EV socket server');
    });

    // Listen for live platform events
    const events = [
      'port_status_changed',
      'station_availability_updated',
      'tariff_updated',
      'booking_created',
      'booking_cancelled',
      'booking_status_changed',
      'fault_dispatched',
      'fault_accepted',
      'fault_repaired',
      'station_created',
      'safety_alert_created',
      'waitlist_offered',
      'notification_broadcast'
    ];

    events.forEach(eventName => {
      s.on(eventName, (data) => {
        setLiveEvent({ type: eventName, data, timestamp: Date.now() });
      });
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, liveEvent }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
