// src/pages/psychologist/Dashboard.jsx
import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, MessageCircle, User, Mail, Phone,
  CheckCircle, X, LogOut, Edit3, Save, Upload,
  Bell, BellOff, Clock, Send, Video, PhoneCall,
  Shield, Activity, ChevronRight, Smile, BookOpen,
  Flag, FileText, Wind, Zap, Download, TrendingUp,
  AlertCircle, StickyNote, ChevronDown, ChevronUp
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const API = process.env.REACT_APP_API_URL;
const tok = () => localStorage.getItem('token');

const QUICK_REPLIES = [
  "I'm here for you 💙",
  "Take a deep breath 🌬️",
  "You're safe here 🛡️",
  "Can you tell me more?",
  "That sounds really hard",
  "You're not alone in this",
  "Let's try a grounding exercise",
  "You're doing great by reaching out",
];

// Crisis keyword detection
const CRISIS_KEYWORDS = {
  critical: ['suicide', 'kill myself', 'end it all', 'want to die', 'no reason to live', 'better off dead'],
  high: ['self-harm', 'cut myself', 'hurt myself', 'overdose', 'harm myself'],
  moderate: ['hopeless', 'worthless', 'burden', "can't go on", 'give up', 'no point'],
};

const detectCrisis = (text) => {
  const lower = text.toLowerCase();
  for (const [level, keywords] of Object.entries(CRISIS_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) return level;
  }
  return null;
};

const MOOD_ICONS = {
  anxious: '😰', depressed: '😔', overwhelmed: '😵',
  angry: '😠', confused: '🤔', okay: '💬'
};

const CRISIS_RESOURCES = [
  { id: 'breathing', label: '🌬️ Breathing Exercise', msg: '🌬️ **Box Breathing Exercise**\n\nLet\'s try this together:\n1. Breathe IN for 4 seconds\n2. HOLD for 4 seconds\n3. Breathe OUT for 6 seconds\n4. HOLD for 2 seconds\n\nRepeat 4 times. I\'m right here with you. 💙' },
  { id: 'grounding', label: '🛡️ Grounding Technique', msg: '🛡️ **5-4-3-2-1 Grounding**\n\nLet\'s bring you back to the present:\n• Name 5 things you can SEE\n• Name 4 things you can TOUCH\n• Name 3 things you can HEAR\n• Name 2 things you can SMELL\n• Name 1 thing you can TASTE\n\nTake your time. I\'m here. 💙' },
  { id: 'helplines', label: '📞 Share Helplines', msg: '📞 **Crisis Helplines (India)**\n\n• Vandrevala Foundation: 9999 666 555 (24/7)\n• iCall: 91529 87821 (Mon-Sat, 10AM-8PM)\n• Sneha Foundation: 044 2464 0050 (24/7)\n• NIMHANS: 080 4680 4680\n\nYou can call any of these anytime. 💙' },
  { id: 'affirmations', label: '💙 Affirmations', msg: '💙 **You matter. You are not alone.**\n\n• This feeling is temporary\n• You are stronger than you know\n• Reaching out took courage\n• I am here with you right now\n• One moment at a time is enough\n\nI\'m proud of you for being here. 💙' },
];

export default function PsychologistDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const socket = useSocket();
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const [view, setView] = useState('home'); // home | session | history | profile
  const [pending, setPending] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [pastSessions, setPastSessions] = useState([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(null);
  const [toast, setToast] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [profileData, setProfileData] = useState({ name: '', specialization: '', phone: '' });
  const [imgPreview, setImgPreview] = useState('');
  const [profileImg, setProfileImg] = useState(null);
  const [sessionTimer, setSessionTimer] = useState(0);
  const timerRef = useRef(null);

  // NEW: Crisis & context
  const [riskLevel, setRiskLevel] = useState('low'); // low | moderate | high | critical
  const [crisisAlert, setCrisisAlert] = useState(null);
  const [studentContext, setStudentContext] = useState(null);

  // NEW: Session tools
  const [sessionNotes, setSessionNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [showFlagDialog, setShowFlagDialog] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [showContextPanel, setShowContextPanel] = useState(true);
  const notesAutoSaveRef = useRef(null);

  const notify = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const timeAgo = (d) => {
    const m = Math.floor((Date.now() - new Date(d)) / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    return `${Math.floor(m / 60)}h ago`;
  };

  useEffect(() => {
    if (user) setProfileData({ name: user.name || '', specialization: user.specialization || '', phone: user.phone || '' });
  }, [user]);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch(`${API}/api/v1/emergencies/assigned`, { headers: { Authorization: `Bearer ${tok()}` } });
        const d = await r.json();
        const sessions = d.data || [];
        const active = sessions.find(e => e.status === 'assigned');
        setPastSessions(sessions.filter(e => e.status === 'closed'));
        if (active) {
          setActiveSession(active);
          setView('session');
          const cr = await fetch(`${API}/api/v1/chats/${active._id}`, { headers: { Authorization: `Bearer ${tok()}` } });
          const cd = await cr.json();
          setMessages(cd.messages || []);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  // Session timer
  useEffect(() => {
    if (activeSession) {
      setSessionTimer(0);
      timerRef.current = setInterval(() => setSessionTimer(p => p + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      setSessionTimer(0);
    }
    return () => clearInterval(timerRef.current);
  }, [activeSession]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!socket) return;
    socket.on('new-emergency', (data) => {
      if (!available) return;
      setPending(prev => prev.find(e => e._id === data.emergencyId) ? prev : [...prev, { _id: data.emergencyId, createdAt: data.timestamp, studentName: data.studentName }]);
      notify('🚨 New emergency request!', 'emergency');
    });
    socket.on('new-message', (msg) => {
      setMessages(prev => [...prev, msg]);
      // Check for crisis keywords in student messages
      if (msg.sender?.role === 'student' || msg.senderRole === 'student') {
        checkCrisis(msg.message);
      }
    });
    socket.on('emergency-taken', (data) => setPending(prev => prev.filter(e => e._id !== data.emergencyId)));
    return () => { socket.off('new-emergency'); socket.off('new-message'); socket.off('emergency-taken'); };
  }, [socket, available]);

  const handleAccept = async (id) => {
    setAccepting(id);
    try {
      const r = await fetch(`${API}/api/v1/emergencies/${id}/accept`, { method: 'PATCH', headers: { Authorization: `Bearer ${tok()}` } });
      const d = await r.json();
      if (r.ok) {
        setActiveSession(d.emergency);
        setMessages([]);
        setPending(prev => prev.filter(e => e._id !== id));
        setView('session');
        notify('✅ Session started', 'success');
      } else notify(d.message || 'Failed to accept', 'error');
    } catch { notify('Network error', 'error'); }
    finally { setAccepting(null); }
  };

  const handleEnd = async () => {
    if (!activeSession) return;
    try {
      await fetch(`${API}/api/v1/emergencies/${activeSession._id}/close`, { method: 'PATCH', headers: { Authorization: `Bearer ${tok()}` } });
      setPastSessions(prev => [{ ...activeSession, status: 'closed' }, ...prev]);
      setActiveSession(null);
      setMessages([]);
      setView('home');
      notify('Session closed', 'success');
    } catch { notify('Failed to close session', 'error'); }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!draft.trim() || !activeSession) return;
    const msg = draft;
    setDraft('');
    inputRef.current?.focus();
    try {
      await fetch(`${API}/api/v1/chats`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ emergencyId: activeSession._id, message: msg })
      });
    } catch { notify('Failed to send', 'error'); }
  };

  const handleSaveProfile = async () => {
    try {
      const fd = new FormData();
      Object.entries(profileData).forEach(([k, v]) => fd.append(k, v));
      if (profileImg) fd.append('profileImage', profileImg);
      const r = await fetch(`${API}/api/v1/auth/update-profile`, { method: 'PATCH', headers: { Authorization: `Bearer ${tok()}` }, body: fd });
      if (r.ok) { notify('Profile updated!', 'success'); setEditMode(false); }
    } catch { notify('Failed to update', 'error'); }
  };

  // Crisis detection on incoming messages
  const checkCrisis = useCallback((text) => {
    const level = detectCrisis(text);
    if (level) {
      setRiskLevel(level);
      setCrisisAlert({ level, text: text.substring(0, 80) });
      if (level === 'critical') notify('🚨 CRITICAL: Student may be in danger. Respond immediately.', 'emergency');
      else if (level === 'high') notify('⚠️ High-risk message detected. Crisis tools available.', 'emergency');
    }
  }, []);

  // Auto-save notes
  useEffect(() => {
    if (!sessionNotes || !activeSession) return;
    clearTimeout(notesAutoSaveRef.current);
    notesAutoSaveRef.current = setTimeout(async () => {
      try {
        await fetch(`${API}/api/v1/emergencies/${activeSession._id}/notes`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes: sessionNotes })
        });
      } catch { /* silent fail */ }
    }, 3000);
    return () => clearTimeout(notesAutoSaveRef.current);
  }, [sessionNotes, activeSession]);

  // Load student context when session starts
  useEffect(() => {
    if (!activeSession) { setStudentContext(null); setRiskLevel('low'); setCrisisAlert(null); setSessionNotes(''); return; }
    const loadContext = async () => {
      try {
        const r = await fetch(`${API}/api/v1/emergencies/${activeSession._id}/context`, { headers: { Authorization: `Bearer ${tok()}` } });
        if (r.ok) { const d = await r.json(); setStudentContext(d.data || d); }
      } catch { /* context is optional */ }
    };
    loadContext();
  }, [activeSession]);

  const handleSendResource = (resource) => {
    setDraft(resource.msg);
    inputRef.current?.focus();
  };

  const handleFlagStudent = async () => {
    if (!flagReason) { notify('Please select a reason', 'error'); return; }
    try {
      await fetch(`${API}/api/v1/admin/flag-user`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: activeSession._id, reason: flagReason })
      });
      notify('Report submitted to admin', 'success');
      setShowFlagDialog(false);
      setFlagReason('');
    } catch { notify('Failed to submit report', 'error'); }
  };

  const handleEscalate = async () => {
    if (!window.confirm('Escalate this session to a senior psychologist?')) return;
    try {
      await fetch(`${API}/api/v1/emergencies/${activeSession._id}/escalate`, {
        method: 'POST', headers: { Authorization: `Bearer ${tok()}` }
      });
      notify('Senior psychologist has been notified', 'success');
    } catch { notify('Failed to escalate', 'error'); }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#F5F3FF] flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#312E81] font-semibold">Loading dashboard...</p>
      </div>
    </div>
  );


  return (
    <div className="min-h-screen bg-[#F5F3FF] flex">

      {/* ── TOAST ── */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-5 py-3 rounded-2xl shadow-xl text-white text-sm font-semibold animate-slide-in
          ${toast.type === 'emergency' ? 'bg-[#DC2626]' : toast.type === 'success' ? 'bg-[#7C3AED]' : toast.type === 'error' ? 'bg-red-700' : 'bg-[#312E81]'}`}>
          {toast.type === 'emergency' && <AlertTriangle className="w-4 h-4" />}
          {toast.type === 'success' && <CheckCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* ── FLAG DIALOG ── */}
      {showFlagDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-slide-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#312E81] flex items-center gap-2">
                <Flag className="w-5 h-5 text-red-500" />
                Report Student
              </h2>
              <button onClick={() => setShowFlagDialog(false)} className="w-8 h-8 bg-[#F5F3FF] rounded-full flex items-center justify-center">
                <X className="w-4 h-4 text-[#6D28D9]" />
              </button>
            </div>
            <p className="text-sm text-[#6D28D9] opacity-70 mb-4">This report will be reviewed by admin. The student will not be notified.</p>
            <div className="space-y-2 mb-5">
              {['Abusive language', 'Fake emergency', 'Inappropriate content', 'Repeated misuse', 'Other'].map(r => (
                <button key={r} onClick={() => setFlagReason(r)}
                  className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium border-2 transition-all
                    ${flagReason === r ? 'border-red-400 bg-red-50 text-red-700' : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#312E81] hover:border-[#7C3AED]'}`}>
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowFlagDialog(false)}
                className="flex-1 py-3 rounded-xl border border-[#DDD6FE] text-[#6D28D9] font-semibold text-sm hover:bg-[#F5F3FF]">
                Cancel
              </button>
              <button onClick={handleFlagStudent} disabled={!flagReason}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-colors">
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SIDEBAR ── */}
      <aside className="hidden md:flex flex-col w-64 bg-gradient-to-b from-[#4C1D95] to-[#312E81] text-white min-h-screen sticky top-0">
        {/* Logo */}
        <div className="px-6 py-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center overflow-hidden">
              <img src="/images/pschylogo.svg" alt="logo" className="w-8 h-8 object-contain"
                onError={e => { e.target.style.display = 'none'; }} />
            </div>
            <div>
              <p className="font-bold text-base leading-tight">Bodhi-Mitra</p>
              <p className="text-white/60 text-xs">Psychologist Portal</p>
            </div>
          </div>
        </div>

        {/* Psychologist Info */}
        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center overflow-hidden flex-shrink-0">
              {imgPreview
                ? <img src={imgPreview} alt="avatar" className="w-full h-full object-cover" />
                : <User className="w-5 h-5 text-white" />}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{user?.name}</p>
              <p className="text-white/60 text-xs truncate">{user?.specialization || 'Psychologist'}</p>
            </div>
          </div>
          {/* Availability toggle */}
          <button onClick={() => setAvailable(p => !p)}
            className={`mt-4 w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all
              ${available ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-white/10 text-white/50 border border-white/10'}`}>
            <span className="flex items-center gap-2">
              {available ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              {available ? 'Available' : 'Unavailable'}
            </span>
            <div className={`w-8 h-4 rounded-full transition-all relative ${available ? 'bg-green-400' : 'bg-white/20'}`}>
              <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${available ? 'left-4' : 'left-0.5'}`} />
            </div>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-4 space-y-1">
          {[
            { id: 'home', icon: Activity, label: 'Overview', badge: 0 },
            { id: 'session', icon: MessageCircle, label: 'Live Session', badge: activeSession ? 1 : 0 },
            { id: 'history', icon: BookOpen, label: 'History', badge: 0 },
            { id: 'profile', icon: User, label: 'My Profile', badge: 0 },
          ].map(n => (
            <button key={n.id} onClick={() => setView(n.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all
                ${view === n.id ? 'bg-white/20 text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <span className="flex items-center gap-3">
                <n.icon className="w-4 h-4" />
                {n.label}
              </span>
              {n.badge > 0 && <span className="w-5 h-5 bg-green-400 text-[#312E81] text-[10px] font-bold rounded-full flex items-center justify-center">{n.badge}</span>}
            </button>
          ))}
        </nav>

        {/* Pending emergencies in sidebar */}
        {pending.length > 0 && (
          <div className="mx-4 mb-4 bg-[#DC2626]/20 border border-[#DC2626]/40 rounded-xl p-3">
            <p className="text-xs font-bold text-red-300 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              {pending.length} Pending Request{pending.length > 1 ? 's' : ''}
            </p>
            {pending.slice(0, 2).map(e => (
              <div key={e._id} className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-white/70 truncate">{e.studentName || 'Student'}</span>
                <button onClick={() => { handleAccept(e._id); }}
                  disabled={!!activeSession}
                  className="text-[10px] font-bold bg-white text-[#7C3AED] px-2 py-0.5 rounded-full disabled:opacity-40">
                  Accept
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Logout */}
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
          { id: 'home', icon: Activity, label: 'Home' },
          { id: 'session', icon: MessageCircle, label: 'Session' },
          { id: 'history', icon: BookOpen, label: 'History' },
          { id: 'profile', icon: User, label: 'Profile' },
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

        {/* Top bar (mobile logo + pending badge) */}
        <header className="md:hidden bg-white border-b border-[#DDD6FE] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#7C3AED] rounded-lg flex items-center justify-center overflow-hidden">
              <img src="/images/pschylogo.svg" alt="logo" className="w-6 h-6 object-contain" onError={e => e.target.style.display = 'none'} />
            </div>
            <span className="font-bold text-[#312E81]">Bodhi-Mitra</span>
          </div>
          <div className="flex items-center gap-2">
            {pending.length > 0 && (
              <span className="bg-[#DC2626] text-white text-xs font-bold px-2.5 py-1 rounded-full animate-pulse flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />{pending.length}
              </span>
            )}
            <button onClick={() => setAvailable(p => !p)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all
                ${available ? 'bg-green-50 text-green-700 border-green-300' : 'bg-gray-100 text-gray-500 border-gray-300'}`}>
              {available ? '● On' : '○ Off'}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">

          {/* ══ HOME / OVERVIEW ══ */}
          {view === 'home' && (
            <div className="p-6 max-w-4xl mx-auto space-y-6">

              {/* Welcome banner */}
              <div className="bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] rounded-2xl p-6 text-white relative overflow-hidden">
                <div className="absolute right-0 top-0 w-40 h-40 bg-white/5 rounded-full -translate-y-10 translate-x-10" />
                <div className="absolute right-10 bottom-0 w-24 h-24 bg-white/5 rounded-full translate-y-8" />
                <p className="text-white/70 text-sm mb-1">Welcome back,</p>
                <h1 className="text-2xl font-bold mb-1">{user?.name}</h1>
                <p className="text-white/80 text-sm">{user?.specialization || 'Psychologist'} · Bodhi-Mitra</p>
                <div className="mt-4 flex items-center gap-4">
                  <div className="bg-white/15 rounded-xl px-4 py-2 text-center">
                    <p className="text-xl font-bold">{pastSessions.length}</p>
                    <p className="text-white/70 text-xs">Sessions</p>
                  </div>
                  <div className={`rounded-xl px-4 py-2 text-center ${available ? 'bg-green-500/20' : 'bg-white/10'}`}>
                    <p className="text-xl font-bold">{available ? '●' : '○'}</p>
                    <p className="text-white/70 text-xs">{available ? 'Available' : 'Away'}</p>
                  </div>
                  {activeSession && (
                    <div className="bg-white/15 rounded-xl px-4 py-2 text-center">
                      <p className="text-xl font-bold">1</p>
                      <p className="text-white/70 text-xs">Active</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Active session alert */}
              {activeSession && (
                <div className="bg-white border-l-4 border-l-[#7C3AED] border border-[#DDD6FE] rounded-2xl p-5 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#F5F3FF] rounded-full flex items-center justify-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                    </div>
                    <div>
                      <p className="font-bold text-[#312E81]">Live Session in Progress</p>
                      <p className="text-sm text-[#6D28D9]">Duration: {fmtTime(sessionTimer)}</p>
                    </div>
                  </div>
                  <button onClick={() => setView('session')}
                    className="bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-colors">
                    Open <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Pending emergencies */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-bold text-[#312E81] text-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
                    Emergency Queue
                  </h2>
                  <span className="text-sm text-[#6D28D9]">{pending.length} waiting</span>
                </div>

                {pending.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#DDD6FE] p-8 text-center">
                    <Shield className="w-10 h-10 text-[#7C3AED] mx-auto mb-3 opacity-50" />
                    <p className="text-[#312E81] font-semibold">Queue is clear</p>
                    <p className="text-[#6D28D9] text-sm opacity-70 mt-1">No pending requests right now</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pending.map(e => (
                      <div key={e._id} className="bg-white rounded-2xl border border-[#DDD6FE] p-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-red-50 rounded-full flex items-center justify-center">
                            <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
                          </div>
                          <div>
                            <p className="font-semibold text-[#312E81]">{e.studentName || 'Anonymous Student'}</p>
                            <p className="text-xs text-[#6D28D9] flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />{timeAgo(e.createdAt)}
                            </p>
                          </div>
                        </div>
                        <button onClick={() => handleAccept(e._id)}
                          disabled={accepting === e._id || !!activeSession}
                          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all
                            ${activeSession ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-[#7C3AED] hover:bg-[#6A2DCE] text-white shadow-sm'}`}>
                          {accepting === e._id
                            ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            : <><ChevronRight className="w-4 h-4" />Accept</>}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tips card */}
              <div className="bg-white rounded-2xl border border-[#DDD6FE] p-5">
                <h3 className="font-bold text-[#312E81] mb-3 flex items-center gap-2">
                  <Smile className="w-5 h-5 text-[#7C3AED]" />
                  Session Tips
                </h3>
                <ul className="space-y-2 text-sm text-[#312E81]">
                  {['Start with a warm, non-judgmental greeting', 'Let the student lead the conversation pace', 'Use open-ended questions to encourage sharing', 'Validate feelings before offering guidance', 'End with a safety check and next steps'].map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-[#7C3AED] mt-0.5 flex-shrink-0" />
                      <span className="opacity-80">{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}


          {/* ══ LIVE SESSION ══ */}
          {view === 'session' && (
            <div className="h-[calc(100vh-64px)] md:h-screen flex flex-col">
              {!activeSession ? (
                <div className="flex-1 flex items-center justify-center p-6">
                  <div className="text-center max-w-sm">
                    <div className="w-20 h-20 bg-[#F5F3FF] rounded-full flex items-center justify-center mx-auto mb-5">
                      <MessageCircle className="w-10 h-10 text-[#7C3AED] opacity-50" />
                    </div>
                    <h2 className="text-xl font-bold text-[#312E81] mb-2">No Active Session</h2>
                    <p className="text-[#6D28D9] opacity-70 text-sm mb-5">Accept a request from the queue to begin a session</p>
                    <button onClick={() => setView('home')}
                      className="bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-semibold px-6 py-3 rounded-xl transition-colors">
                      View Queue
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden">

                  {/* Session top bar */}
                  <div className="bg-white border-b border-[#DDD6FE] px-5 py-3 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-10 h-10 bg-[#EDE9FE] rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-[#7C3AED]" />
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />
                      </div>
                      <div>
                        <p className="font-bold text-[#312E81] text-sm flex items-center gap-2">
                          Anonymous Student
                          {studentContext?.mood && (
                            <span className="text-base">{MOOD_ICONS[studentContext.mood] || '💬'}</span>
                          )}
                        </p>
                        <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
                          Live · {fmtTime(sessionTimer)}
                          {studentContext?.sessionCount > 1 && (
                            <span className="ml-2 text-[#6D28D9] opacity-60">· Session #{studentContext.sessionCount}</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Risk level badge */}
                      <span className={`hidden sm:flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border
                        ${riskLevel === 'critical' ? 'bg-red-100 text-red-700 border-red-300 animate-pulse' :
                          riskLevel === 'high' ? 'bg-orange-100 text-orange-700 border-orange-300' :
                            riskLevel === 'moderate' ? 'bg-yellow-100 text-yellow-700 border-yellow-300' :
                              'bg-green-100 text-green-700 border-green-200'}`}>
                        {riskLevel === 'critical' ? '🔴 Critical' : riskLevel === 'high' ? '🟠 High Risk' : riskLevel === 'moderate' ? '🟡 Moderate' : '🟢 Low Risk'}
                      </span>
                      <button className="w-9 h-9 bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-full flex items-center justify-center transition-colors" title="Voice Call">
                        <PhoneCall className="w-4 h-4 text-[#7C3AED]" />
                      </button>
                      <button className="w-9 h-9 bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-full flex items-center justify-center transition-colors" title="Video Call">
                        <Video className="w-4 h-4 text-[#7C3AED]" />
                      </button>
                      {/* Notes toggle */}
                      <button onClick={() => setShowNotes(p => !p)}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${showNotes ? 'bg-[#7C3AED] text-white' : 'bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#7C3AED]'}`} title="Session Notes">
                        <StickyNote className="w-4 h-4" />
                      </button>
                      {/* Flag student */}
                      <button onClick={() => setShowFlagDialog(true)}
                        className="w-9 h-9 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-full flex items-center justify-center transition-colors" title="Flag Student">
                        <Flag className="w-4 h-4" />
                      </button>
                      {/* Escalate */}
                      {(riskLevel === 'critical' || riskLevel === 'high') && (
                        <button onClick={handleEscalate}
                          className="flex items-center gap-1 bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-3 py-2 rounded-xl transition-colors animate-pulse">
                          <Zap className="w-3.5 h-3.5" />
                          Escalate
                        </button>
                      )}
                      <button onClick={handleEnd}
                        className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-[#DC2626] font-semibold text-sm px-4 py-2 rounded-xl transition-colors border border-red-200">
                        <X className="w-4 h-4" />
                        <span className="hidden sm:inline">End</span>
                      </button>
                    </div>
                  </div>

                  {/* Crisis alert banner */}
                  {crisisAlert && (riskLevel === 'critical' || riskLevel === 'high') && (
                    <div className={`px-5 py-3 flex items-center justify-between flex-shrink-0 border-b
                      ${riskLevel === 'critical' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
                      <div className="flex items-center gap-2">
                        <AlertCircle className={`w-4 h-4 flex-shrink-0 ${riskLevel === 'critical' ? 'text-red-600' : 'text-orange-600'}`} />
                        <p className={`text-xs font-semibold ${riskLevel === 'critical' ? 'text-red-700' : 'text-orange-700'}`}>
                          {riskLevel === 'critical' ? '🚨 Critical keyword detected — respond with care' : '⚠️ High-risk message — consider crisis intervention'}
                        </p>
                      </div>
                      <button onClick={() => setCrisisAlert(null)} className="text-gray-400 hover:text-gray-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Student context panel */}
                  {studentContext && (
                    <div className="bg-[#F5F3FF] border-b border-[#DDD6FE] flex-shrink-0">
                      <button onClick={() => setShowContextPanel(p => !p)}
                        className="w-full px-5 py-2 flex items-center justify-between text-xs font-semibold text-[#6D28D9]">
                        <span className="flex items-center gap-2">
                          <TrendingUp className="w-3.5 h-3.5" />
                          Student Context
                          {studentContext.isUrgent && <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full text-[10px] font-bold">Urgent</span>}
                        </span>
                        {showContextPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      {showContextPanel && (
                        <div className="px-5 pb-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="bg-white rounded-xl p-2.5 text-center border border-[#DDD6FE]">
                            <p className="text-lg font-bold text-[#7C3AED]">{studentContext.sessionCount || 1}</p>
                            <p className="text-[10px] text-[#6D28D9] opacity-70">Sessions</p>
                          </div>
                          <div className="bg-white rounded-xl p-2.5 text-center border border-[#DDD6FE]">
                            <p className="text-lg">{MOOD_ICONS[studentContext.mood] || '💬'}</p>
                            <p className="text-[10px] text-[#6D28D9] opacity-70 capitalize">{studentContext.mood || 'Unknown'}</p>
                          </div>
                          {studentContext.lastSession && (
                            <div className="bg-white rounded-xl p-2.5 text-center border border-[#DDD6FE]">
                              <p className="text-xs font-bold text-[#312E81]">{timeAgo(studentContext.lastSession)}</p>
                              <p className="text-[10px] text-[#6D28D9] opacity-70">Last session</p>
                            </div>
                          )}
                          <div className={`rounded-xl p-2.5 text-center border ${riskLevel === 'critical' ? 'bg-red-50 border-red-200' : riskLevel === 'high' ? 'bg-orange-50 border-orange-200' : riskLevel === 'moderate' ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'}`}>
                            <p className="text-xs font-bold capitalize text-[#312E81]">{riskLevel}</p>
                            <p className="text-[10px] text-[#6D28D9] opacity-70">Risk level</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Session notes panel */}
                  {showNotes && (
                    <div className="bg-yellow-50 border-b border-yellow-200 px-5 py-3 flex-shrink-0">
                      <p className="text-xs font-bold text-yellow-700 mb-2 flex items-center gap-1">
                        <StickyNote className="w-3.5 h-3.5" />
                        Private Session Notes (not visible to student · auto-saved)
                      </p>
                      <textarea value={sessionNotes} onChange={e => setSessionNotes(e.target.value)}
                        placeholder="Document key concerns, techniques used, follow-up recommendations..."
                        rows={3}
                        className="w-full px-3 py-2 bg-white border border-yellow-200 rounded-xl text-xs text-[#312E81] outline-none focus:ring-2 focus:ring-yellow-300 resize-none" />
                    </div>
                  )}

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 space-y-4 bg-[#FAFAFA]">
                    {messages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center py-12">
                        <div className="w-16 h-16 bg-[#F5F3FF] rounded-full flex items-center justify-center mb-4">
                          <img src="/images/pschylogo.svg" alt="logo" className="w-10 h-10 object-contain" onError={e => e.target.style.display = 'none'} />
                        </div>
                        <p className="text-[#312E81] font-semibold">Session started</p>
                        <p className="text-[#6D28D9] opacity-60 text-sm mt-1">Send a warm greeting to begin</p>
                      </div>
                    ) : messages.map((msg, i) => {
                      const mine = msg.sender?._id === user?.id || msg.senderId === user?.id || msg.sender?.role === 'psychologist';
                      const crisis = !mine ? detectCrisis(msg.message) : null;
                      return (
                        <div key={i} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                          {!mine && (
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${crisis ? 'bg-red-100' : 'bg-[#EDE9FE]'}`}>
                              {crisis ? <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> : <User className="w-3.5 h-3.5 text-[#7C3AED]" />}
                            </div>
                          )}
                          <div className={`max-w-xs md:max-w-md px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm
                            ${mine ? 'bg-[#7C3AED] text-white rounded-br-sm' :
                              crisis === 'critical' ? 'bg-red-50 text-[#312E81] rounded-bl-sm border-2 border-red-400' :
                                crisis === 'high' ? 'bg-orange-50 text-[#312E81] rounded-bl-sm border-2 border-orange-400' :
                                  crisis === 'moderate' ? 'bg-yellow-50 text-[#312E81] rounded-bl-sm border border-yellow-300' :
                                    'bg-white text-[#312E81] rounded-bl-sm border border-[#DDD6FE]'}`}>
                            {crisis && (
                              <p className={`text-[10px] font-bold mb-1 flex items-center gap-1
                                ${crisis === 'critical' ? 'text-red-600' : crisis === 'high' ? 'text-orange-600' : 'text-yellow-600'}`}>
                                <AlertTriangle className="w-3 h-3" />
                                {crisis === 'critical' ? 'Critical keyword' : crisis === 'high' ? 'High-risk keyword' : 'Moderate keyword'}
                              </p>
                            )}
                            <p>{msg.message}</p>
                            <p className={`text-[10px] mt-1.5 ${mine ? 'text-white/50 text-right' : 'text-[#6D28D9]/40'}`}>
                              {new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          {mine && (
                            <div className="w-7 h-7 bg-[#7C3AED] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                              {imgPreview ? <img src={imgPreview} alt="me" className="w-full h-full object-cover" /> : <User className="w-3.5 h-3.5 text-white" />}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Crisis tools + Quick replies */}
                  <div className="bg-white border-t border-[#DDD6FE] flex-shrink-0">
                    {/* Crisis tools row */}
                    <div className="px-4 pt-2 pb-1 flex gap-2 overflow-x-auto border-b border-[#F5F3FF]">
                      <span className="flex-shrink-0 text-[10px] font-bold text-[#6D28D9] opacity-50 self-center pr-1">TOOLS:</span>
                      {CRISIS_RESOURCES.map(r => (
                        <button key={r.id} onClick={() => handleSendResource(r)}
                          className="flex-shrink-0 text-xs bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#7C3AED] px-3 py-1.5 rounded-full transition-colors whitespace-nowrap font-medium">
                          {r.label}
                        </button>
                      ))}
                    </div>
                    {/* Quick replies row */}
                    <div className="px-4 py-2 flex gap-2 overflow-x-auto">
                      {QUICK_REPLIES.map(q => (
                        <button key={q} onClick={() => { setDraft(q); inputRef.current?.focus(); }}
                          className="flex-shrink-0 text-xs bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#7C3AED] px-3 py-1.5 rounded-full border border-[#DDD6FE] transition-colors whitespace-nowrap">
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Input */}
                  <div className="bg-white border-t border-[#DDD6FE] px-4 py-3 flex-shrink-0">
                    <form onSubmit={handleSend} className="flex items-end gap-3">
                      <textarea ref={inputRef} value={draft}
                        onChange={e => setDraft(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                        placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
                        rows={1}
                        className="flex-1 px-4 py-3 bg-[#F5F3FF] border border-[#DDD6FE] rounded-2xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none resize-none text-sm text-[#312E81] placeholder-[#6D28D9]/40"
                      />
                      <button type="submit" disabled={!draft.trim()}
                        className="w-11 h-11 bg-[#7C3AED] hover:bg-[#6A2DCE] disabled:opacity-40 text-white rounded-2xl flex items-center justify-center transition-colors flex-shrink-0 shadow-sm">
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}


          {/* ══ HISTORY ══ */}
          {view === 'history' && (
            <div className="p-6 max-w-3xl mx-auto space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-[#312E81]">Session History</h2>
                <span className="text-sm text-[#6D28D9] bg-[#F5F3FF] px-3 py-1 rounded-full border border-[#DDD6FE]">
                  {pastSessions.length} total
                </span>
              </div>

              {pastSessions.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DDD6FE] p-12 text-center">
                  <BookOpen className="w-10 h-10 text-[#7C3AED] mx-auto mb-3 opacity-40" />
                  <p className="text-[#312E81] font-semibold">No sessions yet</p>
                  <p className="text-[#6D28D9] text-sm opacity-60 mt-1">Completed sessions will appear here</p>
                </div>
              ) : (
                pastSessions.map((s, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-[#DDD6FE] p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-[#F5F3FF] rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-[#7C3AED]" />
                      </div>
                      <div>
                        <p className="font-semibold text-[#312E81]">Anonymous Student</p>
                        <p className="text-xs text-[#6D28D9] mt-0.5">
                          {new Date(s.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Completed
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ══ PROFILE ══ */}
          {view === 'profile' && (
            <div className="p-6 max-w-xl mx-auto">
              <div className="bg-white rounded-2xl border border-[#DDD6FE] shadow-sm overflow-hidden">
                {/* Banner */}
                <div className="h-28 bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] relative">
                  <div className="absolute inset-0 opacity-20"
                    style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                </div>

                <div className="px-6 pb-6">
                  <div className="flex items-end justify-between -mt-12 mb-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-2xl border-4 border-white bg-[#EDE9FE] flex items-center justify-center shadow-lg overflow-hidden">
                        {imgPreview
                          ? <img src={imgPreview} alt="avatar" className="w-full h-full object-cover" />
                          : <User className="w-10 h-10 text-[#7C3AED]" />}
                      </div>
                      {editMode && (
                        <label className="absolute -bottom-1 -right-1 w-8 h-8 bg-[#7C3AED] rounded-xl flex items-center justify-center cursor-pointer border-2 border-white shadow-sm">
                          <Upload className="w-3.5 h-3.5 text-white" />
                          <input type="file" accept="image/*" className="hidden"
                            onChange={e => {
                              const f = e.target.files[0];
                              if (f) { setProfileImg(f); const r = new FileReader(); r.onloadend = () => setImgPreview(r.result); r.readAsDataURL(f); }
                            }} />
                        </label>
                      )}
                    </div>
                    <button onClick={() => setEditMode(p => !p)}
                      className="flex items-center gap-2 text-sm font-semibold text-[#7C3AED] bg-[#F5F3FF] hover:bg-[#EDE9FE] px-4 py-2 rounded-xl border border-[#DDD6FE] transition-colors">
                      <Edit3 className="w-4 h-4" />
                      {editMode ? 'Cancel' : 'Edit Profile'}
                    </button>
                  </div>

                  {!editMode ? (
                    <div className="space-y-5">
                      <div>
                        <h2 className="text-2xl font-bold text-[#312E81]">{user?.name}</h2>
                        <p className="text-[#6D28D9] mt-0.5">{user?.specialization || 'Psychologist'}</p>
                      </div>
                      <div className="space-y-3 pt-4 border-t border-[#DDD6FE]">
                        <div className="flex items-center gap-3 text-[#312E81]">
                          <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center">
                            <Mail className="w-4 h-4 text-[#7C3AED]" />
                          </div>
                          <span className="text-sm">{user?.email}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[#312E81]">
                          <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center">
                            <Phone className="w-4 h-4 text-[#7C3AED]" />
                          </div>
                          <span className="text-sm">{user?.phone || 'Not set'}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[#312E81]">
                          <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center">
                            <Shield className="w-4 h-4 text-[#7C3AED]" />
                          </div>
                          <span className="text-sm capitalize">{user?.role}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#DDD6FE]">
                        <div className="bg-[#F5F3FF] rounded-xl p-4 text-center">
                          <p className="text-3xl font-bold text-[#7C3AED]">{pastSessions.length}</p>
                          <p className="text-xs text-[#6D28D9] mt-1">Sessions Completed</p>
                        </div>
                        <div className={`rounded-xl p-4 text-center ${available ? 'bg-green-50' : 'bg-gray-50'}`}>
                          <p className={`text-lg font-bold ${available ? 'text-green-700' : 'text-gray-500'}`}>
                            {available ? 'Active' : 'Away'}
                          </p>
                          <p className="text-xs text-[#6D28D9] mt-1">Current Status</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {[
                        { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Your full name' },
                        { label: 'Specialization', key: 'specialization', type: 'text', placeholder: 'e.g. Clinical Psychologist' },
                        { label: 'Phone', key: 'phone', type: 'tel', placeholder: '+91 XXXXX XXXXX' },
                      ].map(f => (
                        <div key={f.key}>
                          <label className="block text-sm font-semibold text-[#312E81] mb-1.5">{f.label}</label>
                          <input type={f.type} value={profileData[f.key]} placeholder={f.placeholder}
                            onChange={e => setProfileData(p => ({ ...p, [f.key]: e.target.value }))}
                            className="w-full px-4 py-3 bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none text-sm text-[#312E81]" />
                        </div>
                      ))}
                      <button onClick={handleSaveProfile}
                        className="w-full bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors mt-2 shadow-sm">
                        <Save className="w-4 h-4" />
                        Save Changes
                      </button>
                    </div>
                  )}
                </div>
              </div>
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
