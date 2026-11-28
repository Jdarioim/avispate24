import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminPage } from './pages/AdminPage';
import { CreateCalendarPage } from './pages/CreateCalendarPage';
import { DemoCalendarPage } from './pages/DemoCalendarPage';
import { EditorPage } from './pages/EditorPage';
import { LandingPage } from './pages/LandingPage';
import { PublicCalendarPage } from './pages/PublicCalendarPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/demo" element={<DemoCalendarPage />} />
        <Route path="/para/:slug" element={<PublicCalendarPage />} />
        <Route path="/crear" element={<CreateCalendarPage />} />
        <Route path="/editar/:token" element={<EditorPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
