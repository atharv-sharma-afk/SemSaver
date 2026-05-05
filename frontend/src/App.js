import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import StudentPage from './components/StudentPage';
import ProfessorPage from './components/ProfessorPage';
import AdminPage from './components/AdminPage';
import LoginPage from './components/Auth/LoginPage';

// --- Protected Route Wrapper ---
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
    </div>
  );

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const defaultPaths = {
      admin: '/admin',
      professor: '/professor',
      student: '/student'
    };
    return <Navigate to={defaultPaths[user.role]} replace />;
  }

  return children;
};

// --- Main Layout Wrapper ---
const AppLayout = ({ children }) => {
  const { user } = useAuth();
  
  return (
    <div className="flex bg-background min-h-screen text-on-background relative z-0">
      {/* Ambient Background Lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 ambient-glow-bg animate-ambient-glow"></div>

      {user && <Sidebar />}
      
      <main className={`flex-1 ${user ? 'md:ml-[300px]' : ''} relative z-10 min-h-screen flex flex-col transition-all duration-300 w-full`}>
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Routes */}
          <Route path="/student" element={
            <ProtectedRoute allowedRoles={['student', 'professor', 'admin']}>
              <AppLayout><StudentPage /></AppLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/professor" element={
            <ProtectedRoute allowedRoles={['professor', 'admin']}>
              <AppLayout><ProfessorPage /></AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AppLayout><AdminPage /></AppLayout>
            </ProtectedRoute>
          } />

          {/* Default Redirection Logic */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
