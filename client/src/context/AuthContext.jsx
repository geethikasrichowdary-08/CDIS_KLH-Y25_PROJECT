import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('tg_ev_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => {
    return localStorage.getItem('tg_ev_token') || null;
  });
  const [vehicles, setVehicles] = useState([]);
  const [activeVehicle, setActiveVehicle] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sync user profile & vehicles
  const refreshUser = async () => {
    const storedToken = localStorage.getItem('tg_ev_token');
    if (!storedToken) return;

    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${storedToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem('tg_ev_user', JSON.stringify(data.user));
        if (data.user.vehicles && data.user.vehicles.length > 0) {
          setVehicles(data.user.vehicles);
          const defaultVeh = data.user.vehicles.find(v => v.is_default) || data.user.vehicles[0];
          setActiveVehicle(defaultVeh);
        }
      } else if (res.status === 401) {
        logout();
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  };

  useEffect(() => {
    if (token) {
      refreshUser();
    }
  }, [token]);

  const login = async (email, password, role) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('tg_ev_token', data.token);
      localStorage.setItem('tg_ev_user', JSON.stringify(data.user));
      await refreshUser();
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, mobile) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, mobile })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('tg_ev_token', data.token);
      localStorage.setItem('tg_ev_user', JSON.stringify(data.user));
      await refreshUser();
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setVehicles([]);
    setActiveVehicle(null);
    localStorage.removeItem('tg_ev_token');
    localStorage.removeItem('tg_ev_user');
  };

  // Demo 1-click accounts
  const quickDemoLogin = async (roleType) => {
    if (roleType === 'admin') {
      return await login('admin@telanganaev.gov.in', 'Admin@123', 'admin');
    } else if (roleType === 'service_person') {
      return await login('service@telanganaev.gov.in', 'Service@123', 'service_person');
    } else {
      return await login('customer@gmail.com', 'Customer@123', 'customer');
    }
  };

  const selectVehicle = (veh) => {
    setActiveVehicle(veh);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user ? user.role : null,
        isAuthenticated: !!token,
        loading,
        login,
        register,
        logout,
        quickDemoLogin,
        vehicles,
        activeVehicle,
        selectVehicle,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
