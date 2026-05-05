import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [];
  
  if (user?.role === 'student' || user?.role === 'admin' || user?.role === 'professor') {
    navItems.push({ path: '/student', icon: 'search', label: 'Research' });
  }
  if (user?.role === 'professor' || user?.role === 'admin') {
    navItems.push({ path: '/professor', icon: 'cloud_upload', label: 'Upload' });
  }
  if (user?.role === 'admin') {
    navItems.push({ path: '/admin', icon: 'admin_panel_settings', label: 'Admin' });
  }

  return (
    <aside className="fixed left-0 top-0 h-full flex flex-col py-8 w-72 border-r border-white/5 bg-slate-950/30 backdrop-blur-[40px] z-50 shadow-[4px_0_24px_rgba(0,0,0,0.5)]">
      <div className="px-8 mb-10 flex items-center gap-4 animate-slide-up-fade" style={{ animationDelay: '0.1s' }}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/80 to-secondary/80 flex items-center justify-center shadow-[0_0_15px_rgba(166,200,255,0.3)]">
          <span className="material-symbols-outlined text-background text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>terminal</span>
        </div>
        <span className="text-xl font-bold tracking-tighter text-white drop-shadow-md">SemSaver</span>
      </div>

      <nav className="flex-1 px-4 space-y-2 animate-slide-up-fade" style={{ animationDelay: '0.3s' }}>
        <div className="px-4 py-2 text-xs font-label-caps text-outline/70 uppercase tracking-widest mb-4">Menu</div>
        
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full ${
                isActive 
                  ? 'bg-white/5 text-primary border-l-2 border-primary px-4 py-3.5 rounded-r-lg flex items-center gap-3 active:scale-[0.98] transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-sm mb-2 sidebar-item-hover'
                  : 'text-slate-400 px-4 py-3.5 rounded-lg flex items-center gap-3 transition-all duration-200 sidebar-item-hover mb-2'
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="truncate font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto px-4 space-y-2 pt-6 animate-slide-up-fade" style={{ animationDelay: '0.4s' }}>
        <button 
          onClick={handleLogout}
          className="w-full text-slate-400 px-4 py-3 rounded-lg flex items-center gap-3 transition-all duration-200 hover:bg-white/5 hover:text-red-400 hover:translate-x-1 sidebar-item-hover"
        >
          <span className="material-symbols-outlined">logout</span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
