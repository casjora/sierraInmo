import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { CompareBar } from './components/CompareBar';
import { ScheduleModal } from './components/ScheduleModal';
import { OwnerModal } from './components/OwnerModal';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { SearchesPage } from './pages/SearchesPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { PanelPage } from './pages/PanelPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col bg-white text-[#0F172A]">
          <Navbar />
          <main className="flex-1 pt-16">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/propiedades" element={<PropertiesPage />} />
              <Route path="/propiedad/:slug" element={<PropertyDetailPage />} />
              <Route path="/busquedas" element={<SearchesPage />} />
              <Route path="/calculadora" element={<CalculatorPage />} />
              <Route path="/panel" element={<PanelPage />} />
              <Route path="/admin" element={<PanelPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </main>
          <Footer />

          <CompareBar />
          <WhatsAppFloat />
          <ScheduleModal />
          <OwnerModal />
          <AuthModal />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
