import React from 'react';

const AdminPage = () => {
  return (
    <div className="flex-1 p-6 lg:p-10 pt-24 max-w-container-max mx-auto w-full z-10 relative">
      <div className="w-full max-w-6xl space-y-12">
        <div className="mb-14">
          <span className="font-label-caps text-xs text-primary/80 tracking-[0.2em] block mb-3 font-semibold">PLATFORM OVERVIEW</span>
          <h2 className="font-headline-lg text-4xl text-white font-semibold tracking-tight">Administrative Control</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glass-card p-10 rounded-2xl relative group overflow-hidden h-64">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <span className="font-label-caps text-[11px] text-slate-400/80 uppercase tracking-[0.15em] font-semibold block mb-8">Total Users</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display-xl text-6xl leading-none text-white font-semibold tracking-tighter">12,482</span>
                </div>
              </div>
              <div className="mt-8 flex items-center gap-2 text-primary/90 text-sm font-medium bg-primary/10 w-fit px-3 py-1.5 rounded-full">
                <span className="material-symbols-outlined text-[16px]">trending_up</span>
                <span>Active</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-10 rounded-2xl relative group overflow-hidden h-64">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <span className="font-label-caps text-[11px] text-slate-400/80 uppercase tracking-[0.15em] font-semibold block mb-8">Total Queries</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display-xl text-6xl leading-none text-white font-semibold tracking-tighter">84.2k</span>
                </div>
              </div>
              <div className="mt-8 flex items-center gap-2 text-indigo-400 text-sm font-medium bg-indigo-500/10 w-fit px-3 py-1.5 rounded-full">
                <span className="material-symbols-outlined text-[16px]">database</span>
                <span>Optimized indexing</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-10 rounded-2xl relative group overflow-hidden h-64">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <span className="font-label-caps text-[11px] text-slate-400/80 uppercase tracking-[0.15em] font-semibold block mb-8">System Status</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display-xl text-6xl leading-none text-white font-semibold tracking-tight">99.9%</span>
                  <span className="text-emerald-400 font-medium text-lg">Uptime</span>
                </div>
              </div>
              <div className="mt-8 flex items-center gap-2 text-slate-400 text-sm font-medium bg-white/5 w-fit px-3 py-1.5 rounded-full border border-white/5">
                <span className="material-symbols-outlined text-[16px]">update</span>
                <span>Online</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
