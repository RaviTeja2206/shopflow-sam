// @refresh reset
import React, { createContext, useState, useEffect, useContext } from 'react';
import api, { AUTH_API } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await api.get(`${AUTH_API}/users/me`);
        setUser(response.data);
      } catch (error) {
        console.error('Failed to fetch user');
        logoutLocalState();
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [token]);

  const login = async (email, password) => {
    const response = await api.post(`${AUTH_API}/auth/login`, { email, password });
    const { access_token, refresh_token } = response.data;
    localStorage.setItem('token', access_token);
    localStorage.setItem('refreshToken', refresh_token);
    setToken(access_token);
    return response.data;
  };

  const register = async (email, password, full_name) => {
    const response = await api.post(`${AUTH_API}/auth/register`, { email, password, full_name });
    return response.data;
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (token && refreshToken) {
        await api.post(`${AUTH_API}/auth/logout`, { refresh_token: refreshToken });
      }
    } catch (error) {
      console.error('Logout API failed', error);
    } finally {
      logoutLocalState();
    }
  };

  const logoutLocalState = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setToken(null);
    setUser(null);
  };

  const updateMe = async (updateData) => {
    const response = await api.put(`${AUTH_API}/users/me`, updateData);
    setUser(response.data);
    return response.data;
  };

  const isAdmin = () => {
    return user?.role === 'admin';
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateMe, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
