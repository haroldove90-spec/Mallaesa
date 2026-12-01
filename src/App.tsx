import React, { useState, useEffect } from 'react';
import { MallaesaProvider, useMallaesa } from './context/MallaesaContext';
import { SplashScreen } from './components/SplashScreen';
import { RoleSelector } from './components/RoleSelector';
import { LoginForm } from './components/LoginForm';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { WebsitePortal } from './views/website/WebsitePortal';
import { ClientPortal } from './views/client/ClientPortal';
import { DirectorDashboard } from './views/director/DirectorDashboard';
import { SalesPortal } from './views/sales/SalesPortal';
import { OperationsPortal } from './views/operations/OperationsPortal';
import { AdminPortal } from './views/admin/AdminPortal';
import { OfficialQuoteCalculatorView } from './components/OfficialQuoteCalculatorView';
import { OfficialCatalogView } from './components/OfficialCatalogView';
import { QuoteHistoryView } from './components/QuoteHistoryView';
import { ProductsCatalogView } from './components/ProductsCatalogView';
import { MallaesaChatbotWidget } from './components/MallaesaChatbotWidget';
import { NotificationToast } from './components/NotificationToast';
import { UserManualModal } from './components/UserManualModal';

import { ROLE_DEFAULT_MODULE } from './types';
import { ROLE_MODULES } from './components/Navigation';

function DashboardContent() {
  const { activeRole, currentModule, setCurrentModule, currentUser, setActiveRole } = useMallaesa();
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('mallaesa_splash_shown') !== 'true';
    } catch {
      return false;
    }
  });

  const handleFinishSplash = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem('mallaesa_splash_shown', 'true');
    } catch {}
  };

  const isAdmin = currentUser?.role === 'director' || currentUser?.username === 'eduardo_siller' || currentUser?.username === 'haroldo90';

  // Synchronize currentModule whenever activeRole changes or if currentModule is not valid for this role
  useEffect(() => {
    if (activeRole) {
      const allowedModules = ROLE_MODULES[activeRole]?.map(m => m.id) || [];
      if (!currentModule || !allowedModules.includes(currentModule)) {
        const defaultMod = ROLE_DEFAULT_MODULE[activeRole] || 'inicio';
        setCurrentModule(defaultMod);
      }
    }
  }, [activeRole, currentModule]);

  return (
    <>
      {/* Splash Screen (Solo se muestra 1 vez por sesión) */}
      {showSplash && (
        <SplashScreen onFinish={handleFinishSplash} />
      )}

      {/* Si no está autenticado, la ÚNICA pantalla de entrada es el formulario de acceso */}
      {!currentUser ? (
        <LoginForm />
      ) : (!activeRole && isAdmin) ? (
        /* Solo el admin (Director general / gerencia) puede navegar y ver el selector de roles */
        <RoleSelector onBackToAdmin={() => setActiveRole('director')} />
      ) : activeRole === 'pagina_web' ? (
        /* Rol Página Web: Sitio Oficial www.mallaesa.com a pantalla completa con navegación responsiva propia */
        <WebsitePortal
          activeModule={currentModule}
          onNavigateModule={setCurrentModule}
        />
      ) : (
        /* Si hay rol activo administrativo/operativo: Dashboard con Cabecera Unificada y Navegación Responsiva */
        <div className="min-h-screen bg-[#F8F9F8] flex flex-col selection:bg-neutral-800 selection:text-white">
          {/* Cabecera Institucional Unificada */}
          <Header />

          {/* Cuerpo Principal con Sidebar en Escritorio y Bottom Bar en Móvil */}
          <div className="flex-1 flex max-w-7xl w-full mx-auto pb-24 md:pb-8">
            {/* Navegación (Sidebar en escritorio y Bottom Bar en móvil) */}
            <Navigation
              currentModule={currentModule}
              onSelectModule={setCurrentModule}
            />

            {/* Área de Trabajo de Alto Rendimiento (Sin pestañas duplicadas) */}
            <main className="flex-1 p-3.5 sm:p-6 md:p-8 overflow-y-auto">
              {activeRole === 'cotizador' && (
                <>
                  {(currentModule === 'cotizador' || !['productos', 'catalogo', 'historial'].includes(currentModule)) && (
                    <OfficialQuoteCalculatorView
                      onGoToHistory={() => setCurrentModule('historial')}
                    />
                  )}
                  {currentModule === 'productos' && (
                    <ProductsCatalogView />
                  )}
                  {currentModule === 'catalogo' && (
                    <OfficialCatalogView
                      onGoToQuote={() => setCurrentModule('cotizador')}
                    />
                  )}
                  {currentModule === 'historial' && (
                    <QuoteHistoryView
                      onGoToQuote={() => setCurrentModule('cotizador')}
                    />
                  )}
                </>
              )}
              {activeRole === 'cliente' && (
                <ClientPortal
                  activeModule={currentModule}
                  onNavigateModule={setCurrentModule}
                />
              )}
              {activeRole === 'director' && (
                <DirectorDashboard
                  activeModule={currentModule}
                  onNavigateModule={setCurrentModule}
                />
              )}
              {activeRole === 'ventas' && (
                <SalesPortal
                  activeModule={currentModule}
                  onNavigateModule={setCurrentModule}
                />
              )}
              {activeRole === 'operaciones' && (
                <OperationsPortal
                  activeModule={currentModule}
                  onNavigateModule={setCurrentModule}
                />
              )}
              {activeRole === 'administracion' && (
                <AdminPortal
                  activeModule={currentModule}
                  onNavigateModule={setCurrentModule}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Botón Flotante (FAB) y Ventana de Asistente Cotizador Mallaesa */}
      <MallaesaChatbotWidget />

      {/* Sistema de Notificaciones Flotantes Toast (Seguro para iframes) */}
      <NotificationToast />

      {/* Manual de Usuario Integral para Cada Rol con Descarga en PDF */}
      <UserManualModal />
    </>
  );
}

export default function App() {
  return (
    <MallaesaProvider>
      <DashboardContent />
    </MallaesaProvider>
  );
}
