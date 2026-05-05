import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const navigate = useNavigate();
  const { user, login } = useAuth();

  React.useEffect(() => {
    if (user) {
      navigate(`/${user.role}`);
    }
  }, [user, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoggingIn(true);

    try {
      // POST to /login
      const response = await fetch('http://localhost:8000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        throw new Error('Invalid email or password');
      }

      const data = await response.json();
      const { token, role } = data;
      
      // Update Context
      login(token, role, email);
      
      // Redirect based on role
      navigate(`/${role}`);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to connect to server');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-gradient-to-b from-[#161b2c] to-[#0b0f1a] w-full">
      {/* Background Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-[radial-gradient(circle,rgba(59,130,246,0.08)_0%,rgba(139,92,246,0.04)_30%,transparent_70%)] pointer-events-none z-0"></div>
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-10" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.65\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")' }}></div>

      <main className="relative z-20 w-full max-w-md animate-fadeIn">
        {/* Login Card */}
        <div className="bg-white/[0.02] backdrop-blur-[40px] border border-white/10 rounded-3xl p-8 md:p-12 shadow-[inset_0_0_20px_rgba(255,255,255,0.02),0_20px_50px_rgba(0,0,0,0.5),0_0_15px_rgba(59,130,246,0.05)]">
          {/* Brand Header */}
          <div className="text-center mb-10">
            <h1 className="text-white text-xl md:text-2xl font-light tracking-[0.4em] uppercase">
              SEMSAVER AI
            </h1>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="text-red-400 text-[13px] text-center bg-red-400/10 py-3 rounded-xl border border-red-400/20">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="email" className="block text-[11px] font-semibold text-gray-500/80 ml-1 uppercase tracking-wider">Email address</label>
              <input 
                id="email" 
                type="email" 
                required 
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="user@university.edu"
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3.5 px-4 text-white placeholder-gray-600/50 focus:outline-none focus:ring-0 focus:shadow-[0_0_20px_rgba(59,130,246,0.15)] focus:border-blue-500/40 focus:bg-white/5 transition-all duration-300"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-end">
                <label htmlFor="password" className="block text-[11px] font-semibold text-gray-500/80 ml-1 uppercase tracking-wider">Password</label>
              </div>
              <input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3.5 px-4 text-white placeholder-gray-600/50 focus:outline-none focus:ring-0 focus:shadow-[0_0_20px_rgba(59,130,246,0.15)] focus:border-blue-500/40 focus:bg-white/5 transition-all duration-300"
              />
            </div>

            <div className="pt-2">
              <button 
                type="submit" 
                disabled={isLoggingIn}
                className="w-full relative flex items-center justify-center bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 text-white font-bold py-4 rounded-xl text-xs uppercase tracking-[0.2em] shadow-xl shadow-blue-900/40 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_15px_30px_-5px_rgba(37,99,235,0.5)] active:translate-y-0 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed bg-[length:200%_auto] hover:bg-[right_center]"
              >
                {isLoggingIn ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Authenticating...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-8 text-center">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full border border-white/[0.03] bg-white/[0.02] backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-[10px] uppercase tracking-tighter text-gray-400">Systems Operational</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
