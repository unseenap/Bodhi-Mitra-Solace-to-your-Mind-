// src/pages/student/Dashboard.jsx
import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, MessageCircle, User, Mail, Phone,
  CheckCircle, X, LogOut, Send, GraduationCap,
  BookOpen, Shield, Clock, ChevronRight, Wind,
  Heart, HelpCircle, Activity, Video, PhoneCall,
  Mic, Pause, Star, Download, Flag, Smile, Frown,
  Meh, AlertCircle
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const API = process.env.REACT_APP_API_URL;
const tok = () => localStorage.getItem('token');

const MOODS = [
  { id: 'anxious', label: 'Anxious', icon: '😰', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  { id: 'depressed', label: 'Depressed', icon: '😔', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  { id: 'overwhelmed', label: 'Overwhelmed', icon: '😵', color: 'bg-red-100 text-red-700 border-red-300' },
  { id: 'angry', label: 'Angry', icon: '😠', color: 'bg-orange-100 text-orange-700 border-orange-300' },
  { id: 'confused', label: 'Confused', icon: '🤔', color: 'bg-purple-100 text-purple-700 border-purple-300' },
  { id: 'okay', label: 'Just need to talk', icon: '💬', color: 'bg-green-100 text-green-700 border-green-300' },
];

const HELPLINES = [
  { name: 'Vandrevala Foundation', number: '9999 666 555', desc: '24/7 mental health support', tag: 'General' },
  { name: 'iCall', number: '91529 87821', desc: 'Phone counseling (Mon-Sat, 10AM-8PM)', tag: 'Students' },
  { name: 'Roshni Helpline', number: '040 6620 2000', desc: 'Suicide prevention & crisis support', tag: 'Crisis' },
  { name: 'Sneha Foundation', number: '044 2464 0050', desc: 'Suicide prevention (24/7)', tag: 'Crisis' },
  { name: 'Manas Foundation', number: '011 2338 9111', desc: 'Mental health counseling', tag: 'General' },
  { name: 'NIMHANS', number: '080 4680 4680', desc: 'Government mental health services', tag: 'Govt' },
];

const BREATHING_STEPS = ['Breathe In', 'Hold', 'Breathe Out', 'Hold'];
const BREATHING_DURATIONS = [4, 4, 6, 2];

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const socket = useSocket();
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const [view, setView] = useState('home'); // home | session | resources | profile
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [pastSessions, setPastSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [waitingForPsych, setWaitingForPsych] = useState(false);
  const [toast, setToast] = useState(null);
  const [sessionTimer, setSessionTimer] = useState(0);
  const timerRef = useRef(null);

  // NEW: Pre-chat check-in
  const [showMoodCheck, setShowMoodCheck] = useState(false);
  const [selectedMood, setSelectedMood] = useState(null);
  const [isUrgent, setIsUrgent] = useState(false);

  // NEW: Session features
  const [isPaused, setIsPaused] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  // Breathing exercise state
  const [breathActive, setBreathActive] = useState(false);
  const [breathStep, setBreathStep] = useState(0);
  const [breathCount, setBreathCount] = useState(0);
  const [breathProgress, setBreathProgress] = useState(0);
  const breathRef = useRef(null);
  const progressRef = useRef(null);

  const notify = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // Load data
  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch(`${API}/api/v1/emergencies/me`, { headers: { Authorization: `Bearer ${tok()}` } });
        const d = await r.json();
        const all = d.emergencies || [];
        const active = all.find(e => e.status === 'assigned');
        const pending = all.find(e => e.status === 'pending');
        setPastSessions(all.filter(e => e.status === 'closed'));
        if (active) {
          setActiveEmergency(active);
          setView('session');
          const cr = await fetch(`${API}/api/v1/chats/${active._id}`, { headers: { Authorization: `Bearer ${tok()}` } });
          const cd = await cr.json();
          setMessages(cd.messages || []);
        } else if (pending) {
          setWaitingForPsych(true);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  // Session timer
  useEffect(() => {
    if (activeEmergency) {
      setSessionTimer(0);
      timerRef.current = setInterval(() => setSessionTimer(p => p + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      setSessionTimer(0);
    }
    return () => clearInterval(timerRef.current);
  }, [activeEmergency]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Socket events
  useEffect(() => {
    if (!socket) return;
    socket.on('psychologist-accepted', (data) => {
      setWaitingForPsych(false);
      setActiveEmergency({ _id: data.emergencyId, psychologist: { _id: data.psychologistId, name: data.psychologistName }, status: 'assigned' });
      setMessages([]);
      setView('session');
      notify(`💙 ${data.psychologistName} has joined your session`, 'success');
    });
    socket.on('new-message', (msg) => setMessages(prev => [...prev, msg]));
    socket.on('emergency-closed', () => {
      setActiveEmergency(null);
      setMessages([]);
      setView('home');
      notify('Session ended by psychologist', 'info');
    });
    return () => { socket.off('psychologist-accepted'); socket.off('new-message'); socket.off('emergency-closed'); };
  }, [socket]);

  // Breathing exercise engine
  useEffect(() => {
    if (!breathActive) { clearInterval(breathRef.current); clearInterval(progressRef.current); return; }
    let step = 0, elapsed = 0;
    setBreathStep(0); setBreathProgress(0);
    const tick = () => {
      elapsed++;
      setBreathProgress((elapsed / BREATHING_DURATIONS[step]) * 100);
      if (elapsed >= BREATHING_DURATIONS[step]) {
        elapsed = 0;
        step = (step + 1) % 4;
        if (step === 0) setBreathCount(p => p + 1);
        setBreathStep(step);
        setBreathProgress(0);
      }
    };
    breathRef.current = setInterval(tick, 1000);
    return () => clearInterval(breathRef.current);
  }, [breathActive]);

  const handleRequest = async () => {
    // Show mood check-in first
    setShowMoodCheck(true);
  };

  const handleMoodSubmit = async () => {
    if (!selectedMood) {
      notify('Please select how you\'re feeling', 'error');
      return;
    }
    setRequesting(true);
    setShowMoodCheck(false);
    try {
      const r = await fetch(`${API}/api/v1/emergencies`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: selectedMood, isUrgent })
      });
      const d = await r.json();
      if (r.ok) {
        setWaitingForPsych(true);
        notify('Request sent! A psychologist will connect shortly 💙', 'success');
      } else {
        notify(d.message || 'Failed to send request', 'error');
      }
    } catch { notify('Network error. Please try again.', 'error'); }
    finally { setRequesting(false); }
  };

  const handleSaveConversation = async () => {
    try {
      const transcript = messages.map(m => `[${new Date(m.timestamp).toLocaleTimeString()}] ${m.sender?.role === 'student' ? 'You' : 'Psychologist'}: ${m.message}`).join('\n');
      const blob = new Blob([transcript], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `session-${new Date().toISOString().split('T')[0]}.txt`;
      a.click();
      notify('Conversation saved', 'success');
      setShowSaveDialog(false);
    } catch { notify('Failed to save', 'error'); }
  };

  const handleEndSession = () => {
    setShowRating(true);
  };

  const handleSubmitRating = async () => {
    try {
      await fetch(`${API}/api/v1/emergencies/${activeEmergency._id}/rate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, feedback })
      });
      notify('Thank you for your feedback', 'success');
      setShowRating(false);
      setActiveEmergency(null);
      setMessages([]);
      setView('home');
      setRating(0);
      setFeedback('');
    } catch { notify('Failed to submit rating', 'error'); }
  };

  const handleReportUnsafe = async () => {
    if (!window.confirm('Do you feel unsafe? This will immediately escalate to a senior psychologist.')) return;
    try {
      await fetch(`${API}/api/v1/emergencies/${activeEmergency._id}/report-unsafe`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}` }
      });
      notify('Alert sent to senior psychologist', 'success');
    } catch { notify('Failed to send alert', 'error'); }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!draft.trim() || !activeEmergency) return;
    const msg = draft;
    setDraft('');
    inputRef.current?.focus();
    try {
      await fetch(`${API}/api/v1/chats`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ emergencyId: activeEmergency._id, message: msg })
      });
    } catch { notify('Failed to send', 'error'); }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#F5F3FF] flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#312E81] font-semibold">Loading your space...</p>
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

      {/* ── MOOD CHECK-IN MODAL ── */}
      {showMoodCheck && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-in">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-[#312E81]">How are you feeling?</h2>
                <p className="text-sm text-[#6D28D9] opacity-70 mt-0.5">This helps your psychologist support you better</p>
              </div>
              <button onClick={() => setShowMoodCheck(false)} className="w-8 h-8 bg-[#F5F3FF] rounded-full flex items-center justify-center hover:bg-[#EDE9FE]">
                <X className="w-4 h-4 text-[#6D28D9]" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {MOODS.map(m => (
                <button key={m.id} onClick={() => setSelectedMood(m.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left
                    ${selectedMood === m.id ? m.color + ' border-current' : 'bg-[#F5F3FF] border-transparent hover:border-[#DDD6FE]'}`}>
                  <span className="text-2xl">{m.icon}</span>
                  <span className="font-semibold text-sm text-[#312E81]">{m.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between p-4 bg-[#F5F3FF] rounded-xl mb-5">
              <div>
                <p className="font-semibold text-[#312E81] text-sm">Is this urgent?</p>
                <p className="text-xs text-[#6D28D9] opacity-70">Mark urgent for priority matching</p>
              </div>
              <button onClick={() => setIsUrgent(p => !p)}
                className={`w-12 h-6 rounded-full transition-all relative ${isUrgent ? 'bg-red-500' : 'bg-gray-300'}`}>
                <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${isUrgent ? 'left-6' : 'left-0.5'}`} />
              </button>
            </div>
            <button onClick={handleMoodSubmit} disabled={!selectedMood || requesting}
              className="w-full bg-[#7C3AED] hover:bg-[#6A2DCE] disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2">
              {requesting
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Sending...</>
                : <><Shield className="w-4 h-4" />Connect with Psychologist</>}
            </button>
          </div>
        </div>
      )}

      {/* ── POST-SESSION RATING MODAL ── */}
      {showRating && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-in">
            <div className="text-center mb-5">
              <div className="w-14 h-14 bg-[#F5F3FF] rounded-full flex items-center justify-center mx-auto mb-3">
                <img src="/images/pschylogo.svg" alt="logo" className="w-9 h-9 object-contain" onError={e => e.target.style.display = 'none'} />
              </div>
              <h2 className="text-xl font-bold text-[#312E81]">How was your session?</h2>
              <p className="text-sm text-[#6D28D9] opacity-70 mt-1">Your feedback helps us improve</p>
            </div>
            <div className="flex justify-center gap-2 mb-5">
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} onClick={() => setRating(s)}
                  className={`w-12 h-12 rounded-full text-2xl transition-all ${s <= rating ? 'bg-[#7C3AED] text-white scale-110' : 'bg-[#F5F3FF] text-[#6D28D9]'}`}>
                  ★
                </button>
              ))}
            </div>
            <textarea value={feedback} onChange={e => setFeedback(e.target.value)}
              placeholder="Share your thoughts (optional)..."
              rows={3}
              className="w-full px-4 py-3 bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none resize-none text-sm text-[#312E81] mb-4" />
            <div className="flex gap-3">
              <button onClick={() => { setShowRating(false); setActiveEmergency(null); setMessages([]); setView('home'); }}
                className="flex-1 py-3 rounded-xl border border-[#DDD6FE] text-[#6D28D9] font-semibold text-sm hover:bg-[#F5F3FF] transition-colors">
                Skip
              </button>
              <button onClick={handleSubmitRating} disabled={!rating}
                className="flex-1 bg-[#7C3AED] hover:bg-[#6A2DCE] disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors text-sm">
                Submit
              </button>
            </div>
          </div>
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
              <p className="text-white/60 text-xs">Student Portal</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{user?.name}</p>
              <p className="text-white/60 text-xs truncate">{user?.rollNumber || 'GBU Student'}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {[
            { id: 'home', icon: Activity, label: 'Home' },
            { id: 'session', icon: MessageCircle, label: 'My Session', badge: activeEmergency ? 1 : 0 },
            { id: 'resources', icon: BookOpen, label: 'Resources' },
            { id: 'profile', icon: User, label: 'My Profile' },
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
          { id: 'resources', icon: BookOpen, label: 'Resources' },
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

        {/* Mobile header */}
        <header className="md:hidden bg-white border-b border-[#DDD6FE] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#7C3AED] rounded-lg flex items-center justify-center overflow-hidden">
              <img src="/images/pschylogo.svg" alt="logo" className="w-6 h-6 object-contain" onError={e => e.target.style.display = 'none'} />
            </div>
            <span className="font-bold text-[#312E81]">Bodhi-Mitra</span>
          </div>
          {activeEmergency && (
            <span className="bg-green-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />Live
            </span>
          )}
        </header>

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">

          {/* ══ HOME ══ */}
          {view === 'home' && (
            <div className="p-6 max-w-4xl mx-auto space-y-6">

              {/* Welcome banner */}
              <div className="bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] rounded-2xl p-6 text-white relative overflow-hidden">
                <div className="absolute right-0 top-0 w-40 h-40 bg-white/5 rounded-full -translate-y-10 translate-x-10" />
                <div className="absolute right-10 bottom-0 w-24 h-24 bg-white/5 rounded-full translate-y-8" />
                <p className="text-white/70 text-sm mb-1">Welcome,</p>
                <h1 className="text-2xl font-bold mb-1">{user?.name}</h1>
                <p className="text-white/80 text-sm">{user?.rollNumber || 'GBU Student'} · Gautam Buddha University</p>
                <div className="mt-4 flex items-center gap-4">
                  <div className="bg-white/15 rounded-xl px-4 py-2 text-center">
                    <p className="text-xl font-bold">{pastSessions.length}</p>
                    <p className="text-white/70 text-xs">Sessions</p>
                  </div>
                  {activeEmergency && (
                    <div className="bg-green-500/20 rounded-xl px-4 py-2 text-center">
                      <p className="text-xl font-bold">●</p>
                      <p className="text-white/70 text-xs">Live</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Active session alert */}
              {activeEmergency && (
                <div className="bg-white border-l-4 border-l-green-500 border border-[#DDD6FE] rounded-2xl p-5 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                    </div>
                    <div>
                      <p className="font-bold text-[#312E81]">Session in Progress</p>
                      <p className="text-sm text-[#6D28D9]">
                        {activeEmergency.psychologist?.name || 'Psychologist'} · {fmtTime(sessionTimer)}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setView('session')}
                    className="bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-colors">
                    Open <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Waiting state */}
              {waitingForPsych && !activeEmergency && (
                <div className="bg-white border border-[#DDD6FE] rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                  <div className="w-10 h-10 border-3 border-[#7C3AED] border-t-transparent rounded-full animate-spin flex-shrink-0" style={{ borderWidth: 3 }} />
                  <div>
                    <p className="font-bold text-[#312E81]">Waiting for a psychologist...</p>
                    <p className="text-sm text-[#6D28D9] opacity-70">Your request has been sent. Please stay on this page.</p>
                  </div>
                </div>
              )}

              {/* Emergency request button */}
              {!activeEmergency && !waitingForPsych && (
                <div className="bg-white rounded-2xl border border-[#DDD6FE] p-6 text-center shadow-sm">
                  <div className="w-16 h-16 bg-[#F5F3FF] rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle className="w-8 h-8 text-[#7C3AED]" />
                  </div>
                  <h2 className="text-lg font-bold text-[#312E81] mb-1">Need to talk?</h2>
                  <p className="text-sm text-[#6D28D9] opacity-70 mb-5">Connect with a psychologist right now. You're not alone.</p>
                  <button onClick={handleRequest} disabled={requesting}
                    className="bg-[#7C3AED] hover:bg-[#6A2DCE] disabled:opacity-60 text-white font-bold px-8 py-3.5 rounded-xl transition-colors shadow-sm flex items-center gap-2 mx-auto">
                    {requesting
                      ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Sending...</>
                      : <><Shield className="w-4 h-4" />Request Support</>}
                  </button>
                </div>
              )}

              {/* Quick access */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: Wind, label: 'Breathing Exercise', sub: 'Calm your mind', action: () => { setView('resources'); } },
                  { icon: HelpCircle, label: 'Helplines', sub: '24/7 support numbers', action: () => { setView('resources'); } },
                  { icon: BookOpen, label: 'Grounding Technique', sub: '5-4-3-2-1 method', action: () => { setView('resources'); } },
                  { icon: Activity, label: 'Past Sessions', sub: `${pastSessions.length} completed`, action: () => { setView('profile'); } },
                ].map((c, i) => (
                  <button key={i} onClick={c.action}
                    className="bg-white rounded-2xl border border-[#DDD6FE] p-4 text-left hover:shadow-md transition-shadow flex items-start gap-3">
                    <div className="w-10 h-10 bg-[#F5F3FF] rounded-xl flex items-center justify-center flex-shrink-0">
                      <c.icon className="w-5 h-5 text-[#7C3AED]" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#312E81] text-sm">{c.label}</p>
                      <p className="text-xs text-[#6D28D9] opacity-70 mt-0.5">{c.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ══ SESSION ══ */}
          {view === 'session' && (
            <div className="h-[calc(100vh-64px)] md:h-screen flex flex-col">
              {!activeEmergency ? (
                <div className="flex-1 flex items-center justify-center p-6">
                  <div className="text-center max-w-sm">
                    <div className="w-20 h-20 bg-[#F5F3FF] rounded-full flex items-center justify-center mx-auto mb-5">
                      <MessageCircle className="w-10 h-10 text-[#7C3AED] opacity-50" />
                    </div>
                    <h2 className="text-xl font-bold text-[#312E81] mb-2">No Active Session</h2>
                    <p className="text-[#6D28D9] opacity-70 text-sm mb-5">Request support from the home screen to start a session</p>
                    <button onClick={() => setView('home')}
                      className="bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-semibold px-6 py-3 rounded-xl transition-colors">
                      Go to Home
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
                        <p className="font-bold text-[#312E81] text-sm">
                          {activeEmergency.psychologist?.name || 'Psychologist'}
                        </p>
                        <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
                          {isPaused ? 'Paused' : `Live · ${fmtTime(sessionTimer)}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Anonymous indicator */}
                      <span className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-50 px-2 py-1 rounded-full border border-green-200">
                        🔒 Anonymous
                      </span>
                      <button className="w-9 h-9 bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-full flex items-center justify-center transition-colors" title="Voice Call">
                        <PhoneCall className="w-4 h-4 text-[#7C3AED]" />
                      </button>
                      <button className="w-9 h-9 bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-full flex items-center justify-center transition-colors" title="Video Call">
                        <Video className="w-4 h-4 text-[#7C3AED]" />
                      </button>
                      {/* Save conversation */}
                      <button onClick={() => handleSaveConversation()}
                        className="w-9 h-9 bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-full flex items-center justify-center transition-colors" title="Save Conversation">
                        <Download className="w-4 h-4 text-[#7C3AED]" />
                      </button>
                      {/* I feel unsafe */}
                      <button onClick={handleReportUnsafe}
                        className="flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs px-3 py-2 rounded-xl transition-colors border border-red-200" title="I feel unsafe">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Unsafe</span>
                      </button>
                      {/* End session */}
                      <button onClick={handleEndSession}
                        className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 text-gray-600 font-semibold text-sm px-4 py-2 rounded-xl transition-colors border border-gray-200">
                        <X className="w-4 h-4" />
                        <span className="hidden sm:inline">End</span>
                      </button>
                    </div>
                  </div>

                  {/* Mood indicator bar */}
                  {selectedMood && (
                    <div className="bg-[#F5F3FF] border-b border-[#DDD6FE] px-5 py-2 flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-[#6D28D9] opacity-70">Your mood:</span>
                      <span className="text-sm">{MOODS.find(m => m.id === selectedMood)?.icon}</span>
                      <span className="text-xs font-semibold text-[#312E81] capitalize">{selectedMood}</span>
                      {isUrgent && <span className="text-[10px] font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full ml-1">Urgent</span>}
                    </div>
                  )}

                  {/* Pause banner */}
                  {isPaused && (
                    <div className="bg-yellow-50 border-b border-yellow-200 px-5 py-2 flex items-center justify-between flex-shrink-0">
                      <p className="text-sm text-yellow-700 font-semibold flex items-center gap-2">
                        <Pause className="w-4 h-4" />
                        Session paused — take your time
                      </p>
                      <button onClick={() => setIsPaused(false)}
                        className="text-xs font-bold text-yellow-700 bg-yellow-100 hover:bg-yellow-200 px-3 py-1.5 rounded-lg transition-colors">
                        Resume
                      </button>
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
                        <p className="text-[#6D28D9] opacity-60 text-sm mt-1">Your psychologist is here. Feel free to share.</p>
                        <p className="text-[10px] text-[#6D28D9] opacity-40 mt-3 flex items-center gap-1">🔒 End-to-end encrypted · Anonymous</p>
                      </div>
                    ) : messages.map((msg, i) => {
                      const mine = msg.sender?._id === user?.id || msg.senderId === user?.id || msg.sender?.role === 'student';
                      return (
                        <div key={i} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                          {!mine && (
                            <div className="w-7 h-7 bg-[#EDE9FE] rounded-full flex items-center justify-center flex-shrink-0">
                              <User className="w-3.5 h-3.5 text-[#7C3AED]" />
                            </div>
                          )}
                          <div className={`max-w-xs md:max-w-md px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm
                            ${mine ? 'bg-[#7C3AED] text-white rounded-br-sm' : 'bg-white text-[#312E81] rounded-bl-sm border border-[#DDD6FE]'}`}>
                            <p>{msg.message}</p>
                            <p className={`text-[10px] mt-1.5 ${mine ? 'text-white/50 text-right' : 'text-[#6D28D9]/40'}`}>
                              {new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          {mine && (
                            <div className="w-7 h-7 bg-[#7C3AED] rounded-full flex items-center justify-center flex-shrink-0">
                              <User className="w-3.5 h-3.5 text-white" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Quick replies */}
                  <div className="bg-white border-t border-[#DDD6FE] px-4 py-2 flex gap-2 overflow-x-auto flex-shrink-0">
                    {["I'm feeling anxious", "I need help", "I'm not okay", "Thank you for listening", "Can we talk more?"].map(q => (
                      <button key={q} onClick={() => { setDraft(q); inputRef.current?.focus(); }}
                        className="flex-shrink-0 text-xs bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#7C3AED] px-3 py-1.5 rounded-full border border-[#DDD6FE] transition-colors whitespace-nowrap">
                        {q}
                      </button>
                    ))}
                    {/* I need a moment */}
                    <button onClick={() => { setIsPaused(true); setDraft('I need a moment, please.'); inputRef.current?.focus(); }}
                      className="flex-shrink-0 text-xs bg-yellow-50 hover:bg-yellow-100 text-yellow-700 px-3 py-1.5 rounded-full border border-yellow-200 transition-colors whitespace-nowrap flex items-center gap-1">
                      <Pause className="w-3 h-3" />I need a moment
                    </button>
                  </div>

                  {/* Input */}
                  <div className="bg-white border-t border-[#DDD6FE] px-4 py-3 flex-shrink-0">
                    <form onSubmit={handleSend} className="flex items-end gap-3">
                      <textarea ref={inputRef} value={draft}
                        onChange={e => setDraft(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                        placeholder="Share what's on your mind... (Enter to send)"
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

          {/* ══ RESOURCES ══ */}
          {view === 'resources' && (
            <div className="p-6 max-w-3xl mx-auto space-y-6">

              {/* Breathing Exercise */}
              <div className="bg-white rounded-2xl border border-[#DDD6FE] p-6 shadow-sm">
                <h2 className="font-bold text-[#312E81] text-lg flex items-center gap-2 mb-4">
                  <Wind className="w-5 h-5 text-[#7C3AED]" />
                  Box Breathing Exercise
                </h2>
                {!breathActive ? (
                  <div className="text-center py-4">
                    <div className="w-24 h-24 rounded-full border-4 border-[#DDD6FE] flex items-center justify-center mx-auto mb-5">
                      <Wind className="w-10 h-10 text-[#7C3AED] opacity-40" />
                    </div>
                    <p className="text-[#6D28D9] text-sm opacity-70 mb-5">4-4-6-2 breathing pattern to reduce anxiety and stress</p>
                    <button onClick={() => setBreathActive(true)}
                      className="bg-[#7C3AED] hover:bg-[#6A2DCE] text-white font-bold px-8 py-3 rounded-xl transition-colors shadow-sm">
                      Start Exercise
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="relative w-32 h-32 mx-auto mb-5">
                      <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                        <circle cx="60" cy="60" r="54" fill="none" stroke="#DDD6FE" strokeWidth="8" />
                        <circle cx="60" cy="60" r="54" fill="none" stroke="#7C3AED" strokeWidth="8"
                          strokeDasharray={`${2 * Math.PI * 54}`}
                          strokeDashoffset={`${2 * Math.PI * 54 * (1 - breathProgress / 100)}`}
                          strokeLinecap="round"
                          style={{ transition: 'stroke-dashoffset 0.9s linear' }} />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-[#7C3AED] font-bold text-base">{BREATHING_STEPS[breathStep]}</p>
                        <p className="text-[#312E81] text-xs mt-0.5">{BREATHING_DURATIONS[breathStep]}s</p>
                      </div>
                    </div>
                    <p className="text-[#6D28D9] text-sm mb-4">Cycle {breathCount + 1}</p>
                    <button onClick={() => { setBreathActive(false); setBreathStep(0); setBreathCount(0); setBreathProgress(0); }}
                      className="text-sm font-semibold text-[#7C3AED] bg-[#F5F3FF] hover:bg-[#EDE9FE] px-6 py-2.5 rounded-xl border border-[#DDD6FE] transition-colors">
                      Stop
                    </button>
                  </div>
                )}
              </div>

              {/* 5-4-3-2-1 Grounding */}
              <div className="bg-white rounded-2xl border border-[#DDD6FE] p-6 shadow-sm">
                <h2 className="font-bold text-[#312E81] text-lg flex items-center gap-2 mb-4">
                  <Shield className="w-5 h-5 text-[#7C3AED]" />
                  5-4-3-2-1 Grounding Technique
                </h2>
                <p className="text-sm text-[#6D28D9] opacity-70 mb-4">Bring yourself back to the present moment</p>
                <div className="space-y-3">
                  {[
                    { n: 5, sense: 'See', prompt: 'Name 5 things you can see around you' },
                    { n: 4, sense: 'Touch', prompt: 'Name 4 things you can physically feel' },
                    { n: 3, sense: 'Hear', prompt: 'Name 3 things you can hear right now' },
                    { n: 2, sense: 'Smell', prompt: 'Name 2 things you can smell' },
                    { n: 1, sense: 'Taste', prompt: 'Name 1 thing you can taste' },
                  ].map(s => (
                    <div key={s.n} className="flex items-center gap-4 p-3 bg-[#F5F3FF] rounded-xl">
                      <div className="w-9 h-9 bg-[#7C3AED] rounded-xl flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-sm">{s.n}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-[#312E81] text-sm">{s.sense}</p>
                        <p className="text-xs text-[#6D28D9] opacity-70">{s.prompt}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Positive Affirmations */}
              <div className="bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] rounded-2xl p-6 text-white">
                <h2 className="font-bold text-lg flex items-center gap-2 mb-4">
                  <CheckCircle className="w-5 h-5" />
                  Affirmations
                </h2>
                <div className="space-y-2">
                  {[
                    'I am worthy of care and support.',
                    'This feeling is temporary. I will get through this.',
                    'I am stronger than I think.',
                    'It is okay to ask for help.',
                    'I deserve peace and happiness.',
                  ].map((a, i) => (
                    <div key={i} className="flex items-start gap-2 bg-white/10 rounded-xl px-4 py-3">
                      <span className="text-white/60 text-xs mt-0.5 flex-shrink-0">{i + 1}.</span>
                      <p className="text-sm text-white/90">{a}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Helplines */}
              <div className="bg-white rounded-2xl border border-[#DDD6FE] p-6 shadow-sm">
                <h2 className="font-bold text-[#312E81] text-lg flex items-center gap-2 mb-4">
                  <Phone className="w-5 h-5 text-[#7C3AED]" />
                  Emergency Helplines
                </h2>
                <div className="space-y-3">
                  {HELPLINES.map((h, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-[#F5F3FF] rounded-xl border border-[#DDD6FE]">
                      <div className="flex-1 min-w-0 mr-3">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold text-[#312E81] text-sm truncate">{h.name}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0
                            ${h.tag === 'Crisis' ? 'bg-red-100 text-red-700' : h.tag === 'Students' ? 'bg-[#EDE9FE] text-[#7C3AED]' : h.tag === 'Govt' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                            {h.tag}
                          </span>
                        </div>
                        <p className="text-xs text-[#6D28D9] opacity-70">{h.desc}</p>
                      </div>
                      <a href={`tel:${h.number.replace(/\s/g, '')}`}
                        className="flex items-center gap-1.5 bg-[#7C3AED] hover:bg-[#6A2DCE] text-white text-xs font-bold px-3 py-2 rounded-xl transition-colors flex-shrink-0">
                        <Phone className="w-3 h-3" />
                        {h.number}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ══ PROFILE ══ */}
          {view === 'profile' && (
            <div className="p-6 max-w-xl mx-auto">
              <div className="bg-white rounded-2xl border border-[#DDD6FE] shadow-sm overflow-hidden">
                <div className="h-28 bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] relative">
                  <div className="absolute inset-0 opacity-20"
                    style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                </div>
                <div className="px-6 pb-6">
                  <div className="flex items-end justify-between -mt-12 mb-6">
                    <div className="w-24 h-24 rounded-2xl border-4 border-white bg-[#EDE9FE] flex items-center justify-center shadow-lg">
                      <GraduationCap className="w-10 h-10 text-[#7C3AED]" />
                    </div>
                  </div>
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-2xl font-bold text-[#312E81]">{user?.name}</h2>
                      <p className="text-[#6D28D9] mt-0.5">Student · Gautam Buddha University</p>
                    </div>
                    <div className="space-y-3 pt-4 border-t border-[#DDD6FE]">
                      <div className="flex items-center gap-3 text-[#312E81]">
                        <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center">
                          <Mail className="w-4 h-4 text-[#7C3AED]" />
                        </div>
                        <span className="text-sm">{user?.email}</span>
                      </div>
                      {user?.phone && (
                        <div className="flex items-center gap-3 text-[#312E81]">
                          <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center">
                            <Phone className="w-4 h-4 text-[#7C3AED]" />
                          </div>
                          <span className="text-sm">{user.phone}</span>
                        </div>
                      )}
                      {user?.rollNumber && (
                        <div className="flex items-center gap-3 text-[#312E81]">
                          <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center">
                            <GraduationCap className="w-4 h-4 text-[#7C3AED]" />
                          </div>
                          <span className="text-sm">{user.rollNumber}</span>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#DDD6FE]">
                      <div className="bg-[#F5F3FF] rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-[#7C3AED]">{pastSessions.length}</p>
                        <p className="text-xs text-[#6D28D9] mt-1">Sessions Completed</p>
                      </div>
                      <div className={`rounded-xl p-4 text-center ${activeEmergency ? 'bg-green-50' : 'bg-gray-50'}`}>
                        <p className={`text-lg font-bold ${activeEmergency ? 'text-green-700' : 'text-gray-500'}`}>
                          {activeEmergency ? 'Active' : 'Idle'}
                        </p>
                        <p className="text-xs text-[#6D28D9] mt-1">Current Status</p>
                      </div>
                    </div>
                  </div>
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
