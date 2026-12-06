import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('worksphere_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('worksphere_token');
    if (!token) {
      setLoading(false);
      return;
    }

    authService
      .getMe()
      .then((res) => {
        const fetched = res.data.user;
        const normalized = {
          id: fetched.id,
          name: fetched.name,
          email: fetched.email,
          role: fetched.role,
          isActive: fetched.isActive,
          employeeId: fetched.employee?.employeeId || null,
          employeeDocId: fetched.employee?._id || null,
          department: fetched.employee?.department?.name || null,
          designation: fetched.employee?.designation || null,
        };
        setUser(normalized);
        localStorage.setItem('worksphere_user', JSON.stringify(normalized));
      })
      .catch(() => {
        localStorage.removeItem('worksphere_token');
        localStorage.removeItem('worksphere_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    const { token, user: loggedInUser } = res.data;
    localStorage.setItem('worksphere_token', token);
    localStorage.setItem('worksphere_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (formData) => {
    const res = await authService.register(formData);
    const { token, user: registeredUser } = res.data;
    localStorage.setItem('worksphere_token', token);
    localStorage.setItem('worksphere_user', JSON.stringify(registeredUser));
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = () => {
    localStorage.removeItem('worksphere_token');
    localStorage.removeItem('worksphere_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
