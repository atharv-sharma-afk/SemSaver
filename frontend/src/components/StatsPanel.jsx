import React, { useState, useEffect, useCallback } from 'react';

const StatCard = ({ icon, label, value, color = 'primary', loading }) => (
  <div className="glass-panel rounded-2xl p-5 flex items-center gap-4 hover:bg-white/[0.07] transition-all duration-300 group">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
      color === 'primary' ? 'bg-primary/10 border-primary/20 group-hover:bg-primary/20'
      : color === 'secondary' ? 'bg-secondary/10 border-secondary/20 group-hover:bg-secondary/20'
      : 'bg-tertiary/10 border-tertiary/20 group-hover:bg-tertiary/20'
    }`}>
      <span className={`material-symbols-outlined text-xl ${
        color === 'primary' ? 'text-primary/70' : color === 'secondary' ? 'text-secondary/70' : 'text-tertiary/70'
      }`}>{icon}</span>
    </div>
    <div>
      <div className={`text-2xl font-bold leading-none mb-1 ${
        color === 'primary' ? 'text-primary' : color === 'secondary' ? 'text-secondary' : 'text-tertiary'
      }`}>
        {loading ? (
          <div className="w-12 h-6 bg-white/10 rounded animate-pulse" />
        ) : (
          <span>{typeof value === 'number' ? value.toLocaleString() : value}</span>
        )}
      </div>
      <p className="text-white/40 text-[10px] font-semibold tracking-widest uppercase">{label}</p>
    </div>
  </div>
);

const StatsPanel = ({ refreshKey }) => {
  const [stats, setStats] = useState({ total_chunks: 0, concepts: 0, relationships: 0 });
  const [loading, setLoading] = useState(true);
  const [model, setModel] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      const [statusRes, graphRes] = await Promise.all([
        fetch('http://localhost:8001/api/v1/status'),
        fetch('http://localhost:8001/api/v1/graph-summary'),
      ]);
      const statusData = await statusRes.json();
      const graphData = await graphRes.json();
      setStats({
        total_chunks: statusData.total_chunks ?? 0,
        concepts: graphData.concepts ?? 0,
        relationships: graphData.relationships ?? 0,
      });
      setModel(statusData.embedding_model ?? '');
    } catch (err) {
      console.warn('StatsPanel: failed to fetch stats', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount and whenever refreshKey changes (after upload)
  useEffect(() => {
    fetchStats();
  }, [fetchStats, refreshKey]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const id = setInterval(fetchStats, 30000);
    return () => clearInterval(id);
  }, [fetchStats]);

  return (
    <div className="border-t border-white/5 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <span className="text-[10px] font-semibold tracking-[0.2em] text-primary/70 uppercase block mb-0.5">Section 03</span>
          <h2 className="text-lg font-bold text-white tracking-tight">Knowledge Summary</h2>
        </div>
        {model && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-white/40 text-[10px] font-semibold">{model.split('/').pop()}</span>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon="splitscreen"
          label="Chunks Indexed"
          value={stats.total_chunks}
          color="primary"
          loading={loading}
        />
        <StatCard
          icon="category"
          label="Concepts Extracted"
          value={stats.concepts}
          color="secondary"
          loading={loading}
        />
        <StatCard
          icon="hub"
          label="Graph Relationships"
          value={stats.relationships}
          color="tertiary"
          loading={loading}
        />
      </div>

      {/* Pipeline legend */}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        {['Upload', 'Extract', 'Embed', 'FAISS', 'Neo4j', 'Retrieve', 'Generate'].map((step, i, arr) => (
          <React.Fragment key={step}>
            <span className="text-white/25 text-[10px] font-semibold tracking-widest uppercase">{step}</span>
            {i < arr.length - 1 && <span className="text-white/10 text-xs">â†’</span>}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default StatsPanel;
