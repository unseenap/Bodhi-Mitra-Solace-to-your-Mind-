// src/pages/admin/Dashboard.jsx
import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, GraduationCap, Mail, Phone, Shield, AlertTriangle,
  CheckCircle, X, LogOut, Plus, Trash2, Search, Activity,
  Users, BarChart3, Eye, Clock, TrendingUp, UserCheck
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const API = process.env.REACT_APP_API_URL;
const tok = () => localStorage.getItem('token');

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);

  const [view, setView] = useState('overview'); // overview | psychologists | students | reports
  const [psychologists, setPsychologists] = useState([]);
  const [students, setStudents] = useState([]);
  const [abuseReports, setAbuseReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddPsych, setShowAddPsych] = useState(false);
  const [newPsych, setNewPsych] = useState({ name: '', email: '', specialization: '', password: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState(null);

  const notify = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, sRes, aRes] = await Promise.all([
          fetch(`${API}/api/v1/admin/psychologists`, { headers: { Authorization: `Bearer ${tok()}` } }),
          fetch(`${API}/api/v1/admin/students`, { headers: { Authorization: `Bearer ${tok()}` } }),
          fetch(`${API}/api/v1/admin/abuse-reports`, { headers: { Authorization: `Bearer ${tok()}` } })
        ]);
        const pData = await pRes.json();
        const sData = await sRes.json();
        const aData = await aRes.json();
        setPsychologists(pData.data || []);
        setStudents(sData.data || []);
        setAbuseReports(aData.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleAddPsych = async () => {
    if (!newPsych.name || !newPsych.email || !newPsych.password) {
      notify('Please fill all fields', 'error');
      return;
    }
    try {
      const r = await fetch(`${API}/api/v1/admin/psychologists`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(newPsych)
      });
      const d = await r.json();
      if (r.ok) {
        setPsychologists(prev => [...prev, d.data]);
        setNewPsych({ name: '', email: '', specialization: '', password: '' });
        setShowAddPsych(false);
        notify('Psychologist added successfully', 'success');
      } else {
        notify(d.message || 'Failed to add psychologist', 'error');
      }
    } catch { notify('Network error', 'error'); }
  };

  const handleDeactivate = async (id, type) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      const r = await fetch(`${API}/api/v1/admin/users/${id}/deactivate`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${tok()}` }
      });
      if (r.ok) {
        if (type === 'psychologist') setPsychologists(prev => prev.filter(p => p._id !== id));
        else setStudents(prev => prev.filter(s => s._id !== id));
        notify('User deactivated', 'success');
      }
    } catch { notify('Failed to deactivate', 'error'); }
  };

  const handleResolve = async (id) => {
    try {
      const r = await fetch(`${API}/api/v1/admin/abuse-reports/${id}/resolve`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${tok()}` }
      });
      if (r.ok) {
        setAbuseReports(prev => prev.map(rep => rep._id === id ? { ...rep, status: 'resolved' } : rep));
        notify('Report resolved', 'success');
      }
    } catch { notify('Failed to resolve', 'error'); }
  };

  const filteredStudents = students.filter(s => {
    const q = searchTerm.toLowerCase();
    const matchSearch = s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q) || s.rollNumber?.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || (statusFilter === 'active' && s.isActive) || (statusFilter === 'inactive' && !s.isActive);
    return matchSearch && matchStatus;
  });

  const pendingReports = abuseReports.filter(r => r.status === 'pending');

  if (loading) return (
    <div className="min-h-screen bg-[#F5F3FF] flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#312E81] font-semibold">Loading admin panel...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F3FF] flex">

      {/* ── TOAST ── */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-5 py-3 rounded-2xl shadow-xl text-white text-sm font-semibold animate-slide-in
          ${toast.type === 'success' ? 'bg-[#7C3AED]' : toast.type === 'error' ? 'bg-red-700' : 'bg-[#312E81]'}`}>
          {toast.type === 'success' && <CheckCircle className="w-4 h-4" />}
          {toast.type === 'error' && <X className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* ── SIDEBAR ── */}
      <aside className="hidden md:flex flex-col w-64 bg-gradient-to-b from-[#4C1D95] to-[#312E81] text-white min-h-screen sticky top-0">
        <div className="px-6 py-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center overflow-hidden">
              <img src="/images/pschylogo.svg" alt="logo" className="w-8 h-8 object-contain"
                onError={e => { e.target.style.display = 'none'; }} />
            </div>
            <div>
              <p className="font-bold text-base leading-tight">Bodhi-Mitra</p>
              <p className="text-white/60 text-xs">Admin Panel</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{user?.name}</p>
              <p className="text-white/60 text-xs">Administrator</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {[
            { id: 'overview', icon: BarChart3, label: 'Overview' },
            { id: 'psychologists', icon: UserCheck, label: 'Psychologists', badge: psychologists.length },
            { id: 'students', icon: Users, label: 'Students', badge: students.length },
            { id: 'reports', icon: AlertTriangle, label: 'Reports', badge: pendingReports.length, alert: pendingReports.length > 0 },
          ].map(n => (
            <button key={n.id} onClick={() => setView(n.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all
                ${view === n.id ? 'bg-white/20 text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <span className="flex items-center gap-3">
                <n.icon className="w-4 h-4" />
                {n.label}
              </span>
              {n.badge > 0 && (
                <span className={`w-5 h-5 text-[10px] font-bold rounded-full flex items-center justify-center
                  ${n.alert ? 'bg-red-400 text-white' : 'bg-white/20 text-white'}`}>
                  {n.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="px-4 pb-6">
          <button onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/60 hover:bg-white/10 hover:text-white text-sm font-medium transition-all">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── MOBILE BOTTOM NAV ── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#DDD6FE] z-40 flex">
        {[
          { id: 'overview', icon: BarChart3, label: 'Overview' },
          { id: 'psychologists', icon: UserCheck, label: 'Psychs' },
          { id: 'students', icon: Users, label: 'Students' },
          { id: 'reports', icon: AlertTriangle, label: 'Reports' },
        ].map(n => (
          <button key={n.id} onClick={() => setView(n.id)}
            className={`flex-1 flex flex-col items-center py-2 text-xs font-medium transition-colors
              ${view === n.id ? 'text-[#7C3AED]' : 'text-[#6D28D9]/50'}`}>
            <n.icon className="w-5 h-5 mb-0.5" />
            {n.label}
          </button>
        ))}
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">

        {/* Mobile header */}
        <header className="md:hidden bg-white border-b border-[#DDD6FE] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#7C3AED] rounded-lg flex items-center justify-center overflow-hidden">
              <img src="/images/pschylogo.svg" alt="logo" className="w-6 h-6 object-contain" onError={e => e.target.style.display = 'none'} />
            </div>
            <span className="font-bold text-[#312E81]">Admin Panel</span>
          </div>
          {pendingReports.length > 0 && (
            <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />{pendingReports.length}
            </span>
          )}
        </header>

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">

          {/* ══ OVERVIEW ══ */}
          {view === 'overview' && (
            <div className="p-6 max-w-5xl mx-auto space-y-6">

              {/* Welcome banner */}
              <div className="bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] rounded-2xl p-6 text-white relative overflow-hidden">
                <div className="absolute right-0 top-0 w-40 h-40 bg-white/5 rounded-full -translate-y-10 translate-x-10" />
                <div className="absolute right-10 bottom-0 w-24 h-24 bg-white/5 rounded-full translate-y-8" />
                <p className="text-white/70 text-sm mb-1">Welcome back,</p>
                <h1 className="text-2xl font-bold mb-1">{user?.name}</h1>
                <p className="text-white/80 text-sm">Administrator · Bodhi-Mitra</p>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Psychologists', value: psychologists.length, icon: UserCheck, color: 'text-[#7C3AED]', bg: 'bg-[#F5F3FF]' },
                  { label: 'Total Students', value: students.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
                  { label: 'Active Students', value: students.filter(s => s.isActive).length, icon: Activity, color: 'text-green-600', bg: 'bg-green-50' },
                  { label: 'Pending Reports', value: pendingReports.length, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
                ].map((s, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-[#DDD6FE] p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center`}>
                        <s.icon className={`w-5 h-5 ${s.color}`} />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-[#312E81]">{s.value}</p>
                    <p className="text-xs text-[#6D28D9] opacity-70 mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Pending reports alert */}
              {pendingReports.length > 0 && (
                <div className="bg-white border-l-4 border-l-red-500 border border-[#DDD6FE] rounded-2xl p-5 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                      <p className="font-bold text-[#312E81]">{pendingReports.length} Unresolved Report{pendingReports.length > 1 ? 's' : ''}</p>
                      <p className="text-sm text-[#6D28D9] opacity-70">Requires your attention</p>
                    </div>
                  </div>
                  <button onClick={() => setView('reports')}
                    className="bg-red-500 hover:bg-red-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
                    Review
                  </button>
                </div>
              )}

              {/* Quick actions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Add Psychologist', sub: 'Register a new counselor', icon: Plus, action: () => { setView('psychologists'); setShowAddPsych(true); } },
                  { label: 'Manage Students', sub: `${students.length} registered`, icon: Users, action: () => setView('students') },
                  { label: 'View Reports', sub: `${pendingReports.length} pending`, icon: Eye, action: () => setView('reports') },
                ].map((a, i) => (
                  <button key={i} onClick={a.action}
                    className="bg-white rounded-2xl border border-[#DDD6FE] p-5 text-left hover:shadow-md transition-shadow flex items-start gap-3">
                    <div className="w-10 h-10 bg-[#F5F3FF] rounded-xl flex items-center justify-center flex-shrink-0">
                      <a.icon className="w-5 h-5 text-[#7C3AED]" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#312E81] text-sm">{a.label}</p>
                      <p className="text-xs text-[#6D28D9] opacity-70 mt-0.5">{a.sub}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Recent psychologists */}
              <div className="bg-white rounded-2xl border border-[#DDD6FE] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-[#312E81] flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-[#7C3AED]" />
                    Psychologists
                  </h2>
                  <button onClick={() => setView('psychologists')} className="text-xs text-[#7C3AED] font-semibold hover:underline">View all</button>
                </div>
                {psychologists.length === 0 ? (
                  <p className="text-center text-[#6D28D9] opacity-60 text-sm py-4">No psychologists registered yet</p>
                ) : (
                  <div className="space-y-2">
                    {psychologists.slice(0, 4).map(p => (
                      <div key={p._id} className="flex items-center gap-3 p-3 bg-[#F5F3FF] rounded-xl">
                        <div className="w-9 h-9 bg-[#EDE9FE] rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-[#7C3AED]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#312E81] text-sm truncate">{p.name}</p>
                          <p className="text-xs text-[#6D28D9] opacity-70 truncate">{p.specialization || p.email}</p>
                        </div>
                        <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex-shrink-0">Active</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ PSYCHOLOGISTS ══ */}
          {view === 'psychologists' && (
            <div className="p-6 max-w-4xl mx-auto space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#312E81]">Psychologists</h2>
                <button onClick={() => setShowAddPsych(p => !p)}
                  className="flex items-center gap-2 bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors shadow-sm">
                  <Plus className="w-4 h-4" />
                  {showAddPsych ? 'Cancel' : 'Add New'}
                </button>
              </div>

              {/* Add form */}
              {showAddPsych && (
                <div className="bg-white rounded-2xl border border-[#DDD6FE] p-6 shadow-sm">
                  <h3 className="font-bold text-[#312E81] mb-4">Register Psychologist</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Dr. Priya Mehta' },
                      { label: 'Email', key: 'email', type: 'email', placeholder: 'priya@gbu.ac.in' },
                      { label: 'Password', key: 'password', type: 'password', placeholder: 'Initial password' },
                    ].map(f => (
                      <div key={f.key}>
                        <label className="block text-sm font-semibold text-[#312E81] mb-1.5">{f.label}</label>
                        <input type={f.type} value={newPsych[f.key]} placeholder={f.placeholder}
                          onChange={e => setNewPsych(p => ({ ...p, [f.key]: e.target.value }))}
                          className="w-full px-4 py-3 bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none text-sm text-[#312E81]" />
                      </div>
                    ))}
                    <div>
                      <label className="block text-sm font-semibold text-[#312E81] mb-1.5">Specialization</label>
                      <select value={newPsych.specialization}
                        onChange={e => setNewPsych(p => ({ ...p, specialization: e.target.value }))}
                        className="w-full px-4 py-3 bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none text-sm text-[#312E81]">
                        <option value="">Select specialization</option>
                        {['Clinical Psychology', 'Counseling Psychology', 'Child Psychology', 'Educational Psychology', 'Health Psychology', 'Other'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button onClick={handleAddPsych}
                    disabled={!newPsych.name || !newPsych.email || !newPsych.password}
                    className="mt-5 bg-[#7C3AED] hover:bg-[#6A2DCE] disabled:opacity-50 text-white font-bold px-8 py-3 rounded-xl transition-colors shadow-sm flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Create Account
                  </button>
                </div>
              )}

              {/* List */}
              {psychologists.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DDD6FE] p-12 text-center">
                  <UserCheck className="w-10 h-10 text-[#7C3AED] mx-auto mb-3 opacity-40" />
                  <p className="text-[#312E81] font-semibold">No psychologists yet</p>
                  <p className="text-[#6D28D9] text-sm opacity-60 mt-1">Add the first one above</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {psychologists.map(p => (
                    <div key={p._id} className="bg-white rounded-2xl border border-[#DDD6FE] p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-[#EDE9FE] rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-6 h-6 text-[#7C3AED]" />
                        </div>
                        <div>
                          <p className="font-semibold text-[#312E81]">{p.name}</p>
                          <p className="text-xs text-[#6D28D9] mt-0.5">{p.specialization || 'Psychologist'}</p>
                          <p className="text-xs text-[#6D28D9] opacity-60 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" />{p.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold bg-green-100 text-green-700 px-3 py-1 rounded-full">Active</span>
                        <button onClick={() => handleDeactivate(p._id, 'psychologist')}
                          className="w-9 h-9 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl flex items-center justify-center transition-colors" title="Deactivate">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══ STUDENTS ══ */}
          {view === 'students' && (
            <div className="p-6 max-w-4xl mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#312E81]">Students
                  <span className="ml-2 text-sm font-normal text-[#6D28D9] bg-[#F5F3FF] px-3 py-1 rounded-full border border-[#DDD6FE]">{filteredStudents.length}</span>
                </h2>
                <div className="flex gap-2">
                  <div className="relative flex-1 sm:flex-none">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6D28D9] opacity-50" />
                    <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                      placeholder="Search..."
                      className="pl-9 pr-4 py-2.5 bg-white border border-[#DDD6FE] rounded-xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none text-sm text-[#312E81] w-full sm:w-48" />
                  </div>
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                    className="px-3 py-2.5 bg-white border border-[#DDD6FE] rounded-xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none text-sm text-[#312E81]">
                    <option value="all">All</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DDD6FE] p-12 text-center">
                  <Users className="w-10 h-10 text-[#7C3AED] mx-auto mb-3 opacity-40" />
                  <p className="text-[#312E81] font-semibold">No students found</p>
                  <p className="text-[#6D28D9] text-sm opacity-60 mt-1">Try adjusting your search or filter</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredStudents.map(s => (
                    <div key={s._id} className="bg-white rounded-2xl border border-[#DDD6FE] p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-[#F5F3FF] rounded-full flex items-center justify-center flex-shrink-0">
                          <GraduationCap className="w-6 h-6 text-[#7C3AED]" />
                        </div>
                        <div>
                          <p className="font-semibold text-[#312E81]">{s.name}</p>
                          <p className="text-xs text-[#6D28D9] mt-0.5 flex items-center gap-1">
                            <GraduationCap className="w-3 h-3" />{s.rollNumber || 'N/A'}
                          </p>
                          <p className="text-xs text-[#6D28D9] opacity-60 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" />{s.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-bold px-3 py-1 rounded-full ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {s.isActive ? 'Active' : 'Inactive'}
                        </span>
                        {s.isActive && (
                          <button onClick={() => handleDeactivate(s._id, 'student')}
                            className="w-9 h-9 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl flex items-center justify-center transition-colors" title="Deactivate">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══ REPORTS ══ */}
          {view === 'reports' && (
            <div className="p-6 max-w-4xl mx-auto space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#312E81]">Abuse Reports</h2>
                <div className="flex gap-2">
                  {['all', 'pending', 'resolved'].map(f => (
                    <button key={f} onClick={() => setStatusFilter(f)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all capitalize
                        ${statusFilter === f ? 'bg-[#7C3AED] text-white border-[#7C3AED]' : 'bg-white text-[#6D28D9] border-[#DDD6FE] hover:border-[#7C3AED]'}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const filtered = abuseReports.filter(r => statusFilter === 'all' || r.status === statusFilter);
                if (filtered.length === 0) return (
                  <div className="bg-white rounded-2xl border border-[#DDD6FE] p-12 text-center">
                    <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3 opacity-60" />
                    <p className="text-[#312E81] font-semibold">No reports found</p>
                    <p className="text-[#6D28D9] text-sm opacity-60 mt-1">
                      {statusFilter === 'pending' ? 'All clear — no pending reports' : 'Nothing to show here'}
                    </p>
                  </div>
                );
                return (
                  <div className="space-y-4">
                    {filtered.map(rep => (
                      <div key={rep._id} className={`bg-white rounded-2xl border shadow-sm p-5
                        ${rep.status === 'pending' ? 'border-l-4 border-l-red-400 border-[#DDD6FE]' : 'border-[#DDD6FE]'}`}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-3 flex-wrap">
                              <span className={`text-xs font-bold px-2.5 py-1 rounded-full
                                ${rep.status === 'pending' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {rep.status === 'pending' ? 'Pending' : 'Resolved'}
                              </span>
                              <span className="text-xs text-[#6D28D9] opacity-60 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(rep.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                              <div className="flex items-center gap-2 text-sm text-[#312E81]">
                                <div className="w-7 h-7 bg-[#F5F3FF] rounded-lg flex items-center justify-center flex-shrink-0">
                                  <User className="w-3.5 h-3.5 text-[#7C3AED]" />
                                </div>
                                <div>
                                  <p className="text-[10px] text-[#6D28D9] opacity-60">Reporter</p>
                                  <p className="font-semibold text-xs">{rep.reporter?.name || 'Anonymous'}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-[#312E81]">
                                <div className="w-7 h-7 bg-red-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                  <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                                </div>
                                <div>
                                  <p className="text-[10px] text-[#6D28D9] opacity-60">Reported</p>
                                  <p className="font-semibold text-xs">{rep.reportedUser?.name || 'Unknown'}</p>
                                </div>
                              </div>
                            </div>
                            {rep.reason && (
                              <p className="text-xs font-semibold text-[#312E81] mb-1">Reason: <span className="font-normal">{rep.reason}</span></p>
                            )}
                            {rep.description && (
                              <p className="text-xs text-[#6D28D9] bg-[#F5F3FF] px-3 py-2 rounded-xl border border-[#DDD6FE]">{rep.description}</p>
                            )}
                          </div>
                          {rep.status === 'pending' && (
                            <button onClick={() => handleResolve(rep._id)}
                              className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors flex-shrink-0 shadow-sm">
                              <CheckCircle className="w-3.5 h-3.5" />
                              Resolve
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

        </main>
      </div>

      <style>{`
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-slide-in { animation: slide-in 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
}
