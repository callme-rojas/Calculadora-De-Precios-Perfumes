import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(localStorage.getItem('userId'));

  useEffect(() => {
    const initAuth = async () => {
      const storedUserId = localStorage.getItem('userId');
      const storedUser = localStorage.getItem('user');
      
      if (storedUserId && storedUser) {
        try {
          const response = await authAPI.verifyToken();
          if (response.data.valid) {
            setUser(JSON.parse(storedUser));
            setUserId(storedUserId);
          } else {
            localStorage.removeItem('userId');
            localStorage.removeItem('user');
            setUserId(null);
          }
        } catch (error) {
          console.error('Error verificando usuario:', error);
          localStorage.removeItem('userId');
          localStorage.removeItem('user');
          setUserId(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (username, password) => {
    try {
      const response = await authAPI.login(username, password);
      const { user: userData } = response.data;
      
      localStorage.setItem('userId', userData.id);
      localStorage.setItem('user', JSON.stringify(userData));
      setUserId(userData.id);
      setUser(userData);
      
      return { success: true, user: userData };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Error al iniciar sesión' 
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      const response = await authAPI.register(username, email, password);
      const { user: userData } = response.data;
      
      localStorage.setItem('userId', userData.id);
      localStorage.setItem('user', JSON.stringify(userData));
      setUserId(userData.id);
      setUser(userData);
      
      return { success: true, user: userData };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Error al registrarse' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('userId');
    localStorage.removeItem('user');
    setUserId(null);
    setUser(null);
  };

  const value = {
    user,
    userId,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user && !!userId
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

