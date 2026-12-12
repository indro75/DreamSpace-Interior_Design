import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import LandingPage from './pages/LandingPage';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const StudioPage = lazy(() => import('./pages/StudioPage'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const AssistantPage = lazy(() => import('./pages/AssistantPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageFallback() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6">
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] text-xs font-medium text-[#5E6158]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#9A6544] animate-pulse" />
        Loading DreamSpace studio...
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AppProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/studio" element={<StudioPage />} />
                  <Route path="/results" element={<ResultsPage />} />
                  <Route path="/results/:id" element={<ResultsPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/assistant" element={<AssistantPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/profile" element={<Navigate to="/settings" replace />} />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AppProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
