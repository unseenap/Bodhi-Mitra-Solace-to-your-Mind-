// src/components/layout/Navbar.jsx
import React, { useState, useContext, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import ProfileMenu from './ProfileMenu';
import {
  User, LogIn, Menu, X, Info, HelpCircle,
  Shield, Mail, Users2, LayoutDashboard, UserPlus
} from 'lucide-react';

const NAV_LINKS = [
  { to: '/about', icon: Info, label: 'About Us' },
  { to: '/experts', icon: Users2, label: 'Our Experts' },
  { to: '/faq', icon: HelpCircle, label: 'Assessment' },
  { to: '/contact', icon: Mail, label: 'Contact' },
  { to: '/privacy', icon: Shield, label: 'Privacy' },
  { to: '/faq', icon: HelpCircle, label: 'FAQ' },
];

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const drawerRef = useRef(null);

  // Shrink navbar on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close drawer on route change
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Close drawer on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (drawerRef.current && !drawerRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Prevent body scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const toDashboard = () => {
    const paths = { student: '/student', psychologist: '/psychologist', admin: '/admin' };
    navigate(paths[user?.role] || '/');
  };

  const isActive = (to) => location.pathname === to;

  return (
    <>
      <nav className={`bg-white border-b border-[#DDD6FE] sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'shadow-md h-14' : 'shadow-sm h-16'}`}>
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between gap-4">

          {/* ── LOGO ── */}
          <Link to="/" className="flex items-center gap-2 flex-shrink-0" onClick={() => setOpen(false)}>
            <img src="/images/logo.svg" alt="GBU" className={`rounded-full object-contain transition-all duration-300 ${scrolled ? 'h-8 w-8' : 'h-10 w-10'}`}
              onError={e => e.target.style.display = 'none'} />
            <div className="w-px h-7 bg-[#DDD6FE]" />
            <img src="/images/pschylogo.svg" alt="Bodhi" className={`rounded-full object-contain transition-all duration-300 ${scrolled ? 'h-8 w-8' : 'h-10 w-10'}`}
              onError={e => e.target.style.display = 'none'} />
            <img src="/images/bodhi-logo.svg" alt="Bodhi-Mitra" className={`object-contain transition-all duration-300 ${scrolled ? 'h-7' : 'h-9'}`}
              onError={e => e.target.style.display = 'none'} />
          </Link>

          {/* ── DESKTOP NAV ── */}
          <div className="hidden lg:flex items-center gap-0.5 flex-1 justify-center">
            {NAV_LINKS.map(({ to, icon: Icon, label }) => (
              <Link key={label} to={to}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap
                  ${isActive(to)
                    ? 'bg-[#F5F3FF] text-[#7C3AED]'
                    : 'text-[#4C1D95] hover:text-[#7C3AED] hover:bg-[#F5F3FF]'}`}>
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                {label}
              </Link>
            ))}
          </div>

          {/* ── DESKTOP AUTH ── */}
          <div className="hidden lg:flex items-center gap-1.5 flex-shrink-0">
            <div className="w-px h-5 bg-[#DDD6FE]" />
            {user ? (
              <>
                <button onClick={toDashboard}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#4C1D95] hover:text-[#7C3AED] hover:bg-[#F5F3FF] transition-all whitespace-nowrap">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Dashboard
                </button>
                <ProfileMenu user={user} onLogout={() => { logout(); }} />
              </>
            ) : (
              <>
                <button onClick={() => navigate('/login')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#4C1D95] hover:text-[#7C3AED] hover:bg-[#F5F3FF] transition-all">
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </button>
                <button onClick={() => navigate('/register')}
                  className="flex items-center gap-1.5 bg-[#7C3AED] hover:bg-[#6D28D9] text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition-all shadow-sm">
                  <UserPlus className="w-3.5 h-3.5" />
                  Register
                </button>
              </>
            )}
          </div>

          {/* ── MOBILE RIGHT ── */}
          <div className="lg:hidden flex items-center gap-2">
            {user && (
              <button onClick={toDashboard}
                className="p-2 rounded-lg text-[#7C3AED] hover:bg-[#F5F3FF] transition-colors">
                <LayoutDashboard className="w-5 h-5" />
              </button>
            )}
            <button onClick={() => setOpen(p => !p)}
              className="p-2 rounded-lg text-[#4C1D95] hover:bg-[#F5F3FF] transition-colors"
              aria-label="Toggle menu">
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </nav>

      {/* ── MOBILE DRAWER OVERLAY ── */}
      <div className={`lg:hidden fixed inset-0 z-40 transition-all duration-300 ${open ? 'visible' : 'invisible'}`}>
        {/* Backdrop */}
        <div className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setOpen(false)} />

        {/* Drawer */}
        <div ref={drawerRef}
          className={`absolute top-0 right-0 h-full w-72 bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out
            ${open ? 'translate-x-0' : 'translate-x-full'}`}>

          {/* Drawer header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#DDD6FE] bg-gradient-to-r from-[#4C1D95] to-[#7C3AED]">
            <div className="flex items-center gap-2">
              <img src="/images/pschylogo.svg" alt="logo" className="w-8 h-8 object-contain rounded-full"
                onError={e => e.target.style.display = 'none'} />
              <span className="text-white font-bold">Bodhi-Mitra</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white p-1 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User info strip */}
          {user && (
            <div className="px-5 py-3 bg-[#F5F3FF] border-b border-[#DDD6FE] flex items-center gap-3">
              <div className="w-9 h-9 bg-[#7C3AED] rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-[#312E81] text-sm truncate">{user.name}</p>
                <p className="text-xs text-[#6D28D9] capitalize">{user.role}</p>
              </div>
            </div>
          )}

          {/* Nav links */}
          <div className="flex-1 overflow-y-auto py-3 px-3">
            <p className="text-xs font-semibold text-[#6D28D9]/50 uppercase tracking-wider px-3 mb-2">Navigation</p>
            {NAV_LINKS.map(({ to, icon: Icon, label }) => (
              <Link key={label} to={to} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium mb-1 transition-all
                  ${isActive(to)
                    ? 'bg-[#F5F3FF] text-[#7C3AED]'
                    : 'text-[#4C1D95] hover:bg-[#F5F3FF] hover:text-[#7C3AED]'}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                  ${isActive(to) ? 'bg-[#7C3AED]' : 'bg-[#F5F3FF]'}`}>
                  <Icon className={`w-4 h-4 ${isActive(to) ? 'text-white' : 'text-[#7C3AED]'}`} />
                </div>
                {label}
              </Link>
            ))}

            {user && (
              <>
                <div className="border-t border-[#DDD6FE] my-3" />
                <p className="text-xs font-semibold text-[#6D28D9]/50 uppercase tracking-wider px-3 mb-2">Account</p>
                <button onClick={() => { toDashboard(); setOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#4C1D95] hover:bg-[#F5F3FF] hover:text-[#7C3AED] transition-all mb-1">
                  <div className="w-8 h-8 bg-[#F5F3FF] rounded-lg flex items-center justify-center flex-shrink-0">
                    <LayoutDashboard className="w-4 h-4 text-[#7C3AED]" />
                  </div>
                  Dashboard
                </button>
              </>
            )}
          </div>

          {/* Drawer footer auth */}
          <div className="px-4 py-4 border-t border-[#DDD6FE]">
            {user ? (
              <button onClick={() => { logout(); setOpen(false); }}
                className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-[#DC2626] font-semibold py-3 rounded-xl text-sm transition-colors border border-red-200">
                <X className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <button onClick={() => { navigate('/login'); setOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 border border-[#DDD6FE] text-[#4C1D95] font-semibold py-3 rounded-xl text-sm hover:bg-[#F5F3FF] transition-colors">
                  <LogIn className="w-4 h-4" />
                  Login
                </button>
                <button onClick={() => { navigate('/register'); setOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold py-3 rounded-xl text-sm transition-colors shadow-sm">
                  <UserPlus className="w-4 h-4" />
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
