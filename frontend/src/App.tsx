import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RequireAdmin, RequireAuth } from './components/RequireAuth';
import { AuthPage } from './pages/AuthPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { FeaturedPage } from './pages/FeaturedPage';
import { WelcomePage } from './pages/WelcomePage';
import { SearchPage } from './pages/SearchPage';
import { BookPage } from './pages/BookPage';
import { SelectSeatsPage } from './pages/SelectSeatsPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { BookingConfirmedPage } from './pages/BookingConfirmedPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { ManageEventsPage } from './pages/admin/ManageEventsPage';
import { EventFormPage } from './pages/admin/EventFormPage';
import { ProfilePage } from './pages/account/ProfilePage';
import { PaymentMethodsPage } from './pages/account/PaymentMethodsPage';
import { NotificationsPage } from './pages/account/NotificationsPage';
import { SecurityPage } from './pages/account/SecurityPage';
import { HelpPage } from './pages/account/HelpPage';

function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<WelcomePage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <FeaturedPage />
          </RequireAuth>
        }
      />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="events/:id" element={<BookPage />} />
        <Route path="events/:id/seats" element={<SelectSeatsPage />} />
        <Route path="events/:id/checkout" element={<CheckoutPage />} />
        <Route path="booking-confirmed" element={<BookingConfirmedPage />} />
        <Route path="my-tickets" element={<MyTicketsPage />} />
        <Route path="account" element={<Navigate to="/account/profile" replace />} />
        <Route path="account/profile" element={<ProfilePage />} />
        <Route path="account/payment-methods" element={<PaymentMethodsPage />} />
        <Route path="account/notifications" element={<NotificationsPage />} />
        <Route path="account/security" element={<SecurityPage />} />
        <Route path="account/help" element={<HelpPage />} />
        <Route path="admin/events" element={<RequireAdmin><ManageEventsPage /></RequireAdmin>} />
        <Route path="admin/events/new" element={<RequireAdmin><EventFormPage mode="add" /></RequireAdmin>} />
        <Route path="admin/events/:id/edit" element={<RequireAdmin><EventFormPage mode="edit" /></RequireAdmin>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
