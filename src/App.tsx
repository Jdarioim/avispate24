import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { CreateCalendarPage } from './pages/CreateCalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { DemoCalendarPage } from './pages/DemoCalendarPage';
import { EditorPage } from './pages/EditorPage';
import { LandingPage } from './pages/LandingPage';
import { PublicCalendarPage } from './pages/PublicCalendarPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/demo" element={<DemoCalendarPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/registro" element={<AuthPage mode="register" />} />
          <Route path="/mis-calendarios" element={<DashboardPage />} />
          <Route path="/crear" element={<CreateCalendarPage />} />
          <Route path="/editar/:token" element={<EditorPage />} />
          <Route path="/para/:slug" element={<PublicCalendarPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
