import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import BookingPage from './pages/BookingPage.jsx';
import TicketPage from './pages/TicketPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import DisplayPage from './pages/DisplayPage.jsx';
import OnboardingPage from './pages/OnboardingPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Selector y Accesos Rápidos de Comercios */}
        <Route path="/" element={<HomePage />} />

        {/* Alta de Comercio (plataforma) */}
        <Route path="/onboarding" element={<OnboardingPage />} />

        {/* Reserva Pública de Cliente por Comercio */}
        <Route path="/b/:slug" element={<BookingPage />} />

        {/* Ticket Individual y Fila Virtual en Vivo */}
        <Route path="/ticket/:appointmentId" element={<TicketPage />} />

        {/* Panel de Recepción y Control del Comercio */}
        <Route path="/admin/:slug" element={<AdminPage />} />

        {/* Pantalla de Sala de Espera / TV */}
        <Route path="/display/:slug" element={<DisplayPage />} />

        {/* Ruta no encontrada */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
