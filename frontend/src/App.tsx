import React, { Suspense, lazy } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { IS_DEMO_MODE } from './config/demo';
import { AuthProvider } from './context/AuthContext';
import { PublicLayout } from './layouts/PublicLayout';
import { GuestRoute } from './components/auth/GuestRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PageLoader } from './components/ui/PageLoader';

// Public & auth routes (lazy-loaded per route; no socket.io-client loaded for public pages)
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);

// Authenticated workspace shell (loads RealtimeProvider + AppLayout on demand)
const ProtectedWorkspace = lazy(() =>
  import('./layouts/ProtectedWorkspace').then((m) => ({ default: m.ProtectedWorkspace }))
);

// Protected student pages (route-level code splitting)
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const MySkillsPage = lazy(() =>
  import('./pages/skills/MySkillsPage').then((m) => ({ default: m.MySkillsPage }))
);
const ExploreSkillsPage = lazy(() =>
  import('./pages/skills/ExploreSkillsPage').then((m) => ({ default: m.ExploreSkillsPage }))
);
const MatchesPage = lazy(() =>
  import('./pages/matches/MatchesPage').then((m) => ({ default: m.MatchesPage }))
);
const ExchangeRequestsPage = lazy(() =>
  import('./pages/exchanges/ExchangeRequestsPage').then((m) => ({
    default: m.ExchangeRequestsPage,
  }))
);
const MyExchangesPage = lazy(() =>
  import('./pages/exchanges/MyExchangesPage').then((m) => ({ default: m.MyExchangesPage }))
);
const ExchangeDetailPage = lazy(() =>
  import('./pages/exchanges/ExchangeDetailPage').then((m) => ({
    default: m.ExchangeDetailPage,
  }))
);
const MessagesPage = lazy(() =>
  import('./pages/messages/MessagesPage').then((m) => ({ default: m.MessagesPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);
const ReviewsPage = lazy(() =>
  import('./pages/reviews/ReviewsPage').then((m) => ({ default: m.ReviewsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const MyProfilePage = lazy(() =>
  import('./pages/profile/MyProfilePage').then((m) => ({ default: m.MyProfilePage }))
);
const EditProfilePage = lazy(() =>
  import('./pages/profile/EditProfilePage').then((m) => ({ default: m.EditProfilePage }))
);
const PublicProfilePage = lazy(() =>
  import('./pages/profile/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage }))
);

export const App: React.FC = () => {
  const Router = IS_DEMO_MODE ? HashRouter : BrowserRouter;

  return (
    <AuthProvider>
      <Router>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />

              {/* Guest-only Auth Routes */}
              <Route element={<GuestRoute />}>
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>
            </Route>

            {/* Protected Student Workspace Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<ProtectedWorkspace />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/my-skills" element={<MySkillsPage />} />
                <Route path="/explore" element={<ExploreSkillsPage />} />
                <Route path="/matches" element={<MatchesPage />} />
                <Route path="/exchange-requests" element={<ExchangeRequestsPage />} />
                <Route path="/exchanges" element={<MyExchangesPage />} />
                <Route path="/exchanges/:exchangeId" element={<ExchangeDetailPage />} />
                <Route path="/messages" element={<MessagesPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/profile" element={<MyProfilePage />} />
                <Route path="/profile/edit" element={<EditProfilePage />} />
                <Route path="/students/:id" element={<PublicProfilePage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
};

export default App;
