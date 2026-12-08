import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultServiceCategories } from '../data/taxonomy';
import { divisionsData, withCoreDivisions } from '../data/divisions';

const AuthContext = createContext(null);
const TOKEN_KEY = 'aurvee_access_token';
export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

async function api(path, { token, ...options } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `The server returned HTTP ${response.status} for ${path}.`);
  return payload;
}

export function useApi() {
  const context = useAuth();
  return useCallback((path, options = {}) => api(path, { token: context.token, ...options }), [context.token]);
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [siteContent, setSiteContent] = useState({});
  const [services, setServices] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [manifesto, setManifesto] = useState([]);
  const [categories, setCategories] = useState([]);
  const [publicTalent, setPublicTalent] = useState([]);
  const [blogPosts, setBlogPosts] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    // Drop keys created by the previous demo-only auth/content implementation.
    ['aurvee_demo_users', 'aurvee_demo_session', 'aurvee_demo_site_content', 'aurvee_demo_services', 'aurvee_demo_portfolio'].forEach((key) => localStorage.removeItem(key));
    let active = true;
    Promise.allSettled([
      api('/api/public/content/site'), api('/api/public/content/services'), api('/api/public/content/portfolio'),
      api('/api/public/content/divisions'), api('/api/public/content/manifesto'), api('/api/public/talent'), api('/api/public/content/talent-categories'), api('/api/public/content/blog'),
    ]).then((results) => {
      if (!active) return;
      const values = results.map((result) => result.status === 'fulfilled' ? result.value : null);
      const [site, serviceData, portfolioData, divisionData, manifestoData, talentData, categoryData, blogData] = values;
      setSiteContent(site && !Array.isArray(site) ? site : {});
      setServices(Array.isArray(serviceData) && serviceData.length ? serviceData : defaultServiceCategories);
      setPortfolio(Array.isArray(portfolioData) ? portfolioData : []);
      setDivisions(withCoreDivisions(divisionData));
      setManifesto(Array.isArray(manifestoData) ? manifestoData : []);
      setPublicTalent(Array.isArray(talentData) ? talentData : []);
      setCategories((Array.isArray(categoryData) && categoryData.length ? categoryData : ['Model', 'Actor', 'Creator', 'Photographer', 'Cinematographer', 'HMU (Hair & Makeup Artist)', 'Stylist']).filter((category) => category !== 'Student'));
      setBlogPosts(Array.isArray(blogData) ? blogData : []);
      const failures = results.filter((result) => result.status === 'rejected');
      if (failures.length) setLoadError(`${failures.length} public content request(s) could not be loaded.`);
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) { setCurrentUser(null); setUsers([]); return undefined; }
    api('/api/auth/me', { token }).then(async (user) => {
      if (!active) return;
      setCurrentUser(user);
      const managerCanViewTalent = user.role === 'manager' && (!Array.isArray(user.managerPermissions) || user.managerPermissions.some((permission) => permission === 'talent' || permission === 'applications'));
      if (!user.mustChangePassword && (user.role === 'admin' || managerCanViewTalent)) {
        const roster = await api('/api/admin/users', { token });
        if (active) setUsers(roster);
      }
    }).catch(() => { localStorage.removeItem(TOKEN_KEY); setToken(null); setCurrentUser(null); }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [token]);

  const login = async (email, password) => {
    try {
      const result = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      localStorage.setItem(TOKEN_KEY, result.token); setToken(result.token); setCurrentUser(result.user); return true;
    } catch { return false; }
  };
  const changePassword = async (password) => {
    const result = await api('/api/auth/password', { token, method: 'POST', body: JSON.stringify({ password }) });
    localStorage.setItem(TOKEN_KEY, result.token);
    setToken(result.token); setCurrentUser(result.user);
    return result.user;
  };
  const logout = () => { localStorage.removeItem(TOKEN_KEY); setToken(null); setCurrentUser(null); setUsers([]); };
  const refreshUsers = async () => { if (token) setUsers(await api('/api/admin/users', { token })); };
  const refreshPublicTalent = async () => { const roster = await api('/api/public/talent'); setPublicTalent(Array.isArray(roster) ? roster : []); };
  const createUser = async (user) => { const created = await api('/api/admin/users', { token, method: 'POST', body: JSON.stringify(user) }); setUsers((previous) => [created, ...previous]); refreshPublicTalent().catch(() => {}); return created; };
  const removeUser = async (id) => { await api(`/api/admin/users/${id}`, { token, method: 'DELETE' }); setUsers((previous) => previous.filter((user) => String(user.id) !== String(id))); refreshPublicTalent().catch(() => {}); };
  const updateUser = async (id, patch) => { const updated = await api(`/api/admin/users/${id}`, { token, method: 'PATCH', body: JSON.stringify(patch) }); setUsers((previous) => previous.map((user) => String(user.id) === String(id) ? updated : user)); if (String(currentUser?.id) === String(id)) setCurrentUser(updated); refreshPublicTalent().catch(() => {}); return updated; };
  const saveContent = async (key, value) => api(`/api/admin/content/${key}`, { token, method: 'PUT', body: JSON.stringify(value) });
  const loadRequests = async () => api('/api/admin/requests', { token });
  const updateRequestStatus = async (id, status) => api(`/api/admin/requests/${id}`, { token, method: 'PATCH', body: JSON.stringify({ status }) });
  const updateSiteContent = async (patch) => { const next = { ...siteContent, ...patch }; await saveContent('site', next); setSiteContent(next); };
  const updateServices = async (next) => { const saved = await saveContent('services', next); setServices(saved); };
  const updatePortfolio = async (next) => { const saved = await saveContent('portfolio', next); setPortfolio(saved); };
  const updateDivisions = async (next) => { const saved = await saveContent('divisions', next); setDivisions(withCoreDivisions(saved)); };
  const updateCategories = async (next) => { const saved = await saveContent('talent-categories', next); setCategories(saved); return saved; };
  const updateBlogPosts = async (next) => { const saved = await saveContent('blog', next); setBlogPosts(Array.isArray(saved) ? saved : []); };
  const updateManifesto = async (next) => { const saved = await saveContent('manifesto', next); setManifesto(saved); };
  const updateMyProfile = async (profile) => { const updated = await api('/api/auth/me', { token, method: 'PATCH', body: JSON.stringify(profile) }); setCurrentUser(updated); refreshPublicTalent().catch(() => {}); return updated; };
  const uploadFile = async (file) => { const body = new FormData(); body.append('file', file); const result = await api('/api/uploads', { token, method: 'POST', body }); return `${API_BASE}${result.url}`; };

  const value = useMemo(() => ({ token, currentUser, users, siteContent, services, portfolio, divisions, manifesto, categories, publicTalent, blogPosts, ready, loadError, login, logout, changePassword, createUser, removeUser, updateUser, updateMyProfile, refreshUsers, loadRequests, updateRequestStatus, updateSiteContent, updateServices, updatePortfolio, updateDivisions, updateManifesto, updateCategories, updateBlogPosts, uploadFile }), [token, currentUser, users, siteContent, services, portfolio, divisions, manifesto, categories, publicTalent, blogPosts, ready, loadError]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
