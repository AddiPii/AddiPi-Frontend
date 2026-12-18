import { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Home, Upload, LayoutDashboard, Shield, User, LogOut, Gauge, ChevronRight, Download } from 'lucide-react';
import { useStore } from '../store/useStore';
import { ConnectionStatus } from './ConnectionStatus';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import useFileDownload from '../hooks/useFileDownload';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isAuthenticated, user, logout } = useStore();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { downloadFile, isLoading: isPrinterConfigDownloading, error: printerConfigDownloadError } = useFileDownload();

  const printerConfigUrl = 'https://raw.githubusercontent.com/AddiPii/CAD/refs/heads/main/Printer%20config/config.ini';

  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t('auth.logoutSuccess'));
      navigate('/');
    } catch {
      toast.error(t('auth.logoutError'));
    }
  };

  const menuItems = [
    { icon: Home, label: t('nav.home'), path: '/', auth: false },
    { icon: LayoutDashboard, label: t('nav.dashboard'), path: '/dashboard', auth: true },
    { icon: Upload, label: t('nav.upload'), path: '/upload', auth: true },
    { icon: User, label: t('nav.profile'), path: '/profile', auth: true },
    { icon: Gauge, label: t('nav.printControl'), path: '/print', auth: false },
    { icon: Shield, label: t('nav.admin'), path: '/admin', auth: true, admin: true },
  ];

  const visibleMenuItems = menuItems.filter(item => {
    if (item.auth && !isAuthenticated) return false;
    if (item.admin && user?.role !== 'admin') return false;
    return true;
  });

  const handleDownloadPrinterConfig = async () => {
    try {
      await downloadFile(printerConfigUrl, 'config.ini');
    } catch {
      toast.error(printerConfigDownloadError ?? t('footer.downloadError'));
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <nav className="bg-card/80 backdrop-blur-xl border-b border-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              {isAuthenticated && (
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="mr-4 p-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  aria-label="Toggle menu"
                >
                  {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
              )}
              
              <Link to="/" className="flex items-center group ml-[-12px]">
                <div className="relative">
                  <div className="absolute inset-3 bg-primary/20 blur-xl rounded-full group-hover:bg-primary/30 transition-colors" />
                  <img src="images/logo-transparent.png" className='w-16 hidden relative sm:block' alt="AddiPi" />
                </div>
                <span className="ml-2 sm:ml-0 text-xl font-semibold text-foreground tracking-tight">
                  AddiPi
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggle />
              <LanguageToggle />
              
              {isAuthenticated ? (
                <>
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary/50 border border-border">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-sm text-foreground font-medium">
                      {user?.firstName} {user?.lastName}
                    </span>
                    {user?.role === 'admin' && (
                      <span className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded-full font-medium border border-primary/20">
                        Admin
                      </span>
                    )}
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors"
                  >
                    <LogOut size={18} />
                    <span className="hidden sm:inline">{t('nav.logout')}</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
                  >
                    {t('nav.register')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Sidebar */}
      {isAuthenticated && (
        <div
          className={`fixed inset-y-0 left-0 z-30 w-72 bg-card/95 backdrop-blur-xl border-r border-border transform transition-transform duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } mt-16`}
        >
          <div className="p-4">
            <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t('nav.navigation')}
            </p>
            <nav className="mt-2 space-y-1">
              {visibleMenuItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg transition-all group ${
                      isActive 
                        ? 'bg-primary/10 text-primary border border-primary/20' 
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={20} className={isActive ? 'text-primary' : 'group-hover:text-foreground'} />
                      <span className="font-medium">{item.label}</span>
                    </div>
                    {isActive && <ChevronRight size={16} className="text-primary" />}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border">
            <div className="px-4 py-3 rounded-lg bg-secondary/50 border border-border">
              <p className="text-xs text-muted-foreground">{t('nav.loggedInAs')}</p>
              <p className="text-sm font-medium text-foreground truncate">
                {user?.email}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-x-0 top-16 bottom-0 z-20 w-full h-[calc(100%-4rem)] bg-background/80 backdrop-blur-sm border-0 p-0 cursor-default"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      <footer className="bg-card/80 backdrop-blur-xl border-t border-border mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-3">
              <div className="flex items-center gap-1">
                <img src="images/logo-transparent.png" className="w-10 ml-[-10px]" alt="AddiPi" />
                <span className="text-lg font-semibold text-foreground">AddiPi</span>
              </div>
              <p className="text-sm text-muted-foreground pr-40">
                {t('footer.description')}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground">{t('footer.links')}</p>
              <div className="grid gap-2 text-sm">
                <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">{t('nav.home')}</Link>
                <Link to="/upload" className="text-muted-foreground hover:text-foreground transition-colors">{t('nav.upload')}</Link>
                <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">{t('nav.dashboard')}</Link>
                <Link to="/profile" className="text-muted-foreground hover:text-foreground transition-colors">{t('nav.profile')}</Link>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground">{t('footer.contact')}</p>
              <div className="grid gap-2 text-sm">
                <a
                  href="mailto:addipiservice@gmail.com"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  addipiservice@gmail.com
                </a>
                <a
                  href="https://github.com/AddiPii"
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/ovez/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  LinkedIn
                </a>
                <button
                  type="button"
                  onClick={handleDownloadPrinterConfig}
                  disabled={isPrinterConfigDownloading}
                  className="flex mt-1 items-center gap-2 text-left text-muted-foreground hover:text-foreground transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Download size={16} />
                  <span>{isPrinterConfigDownloading ? t('footer.downloadingPrinterConfig') : t('footer.downloadPrinterConfig')}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-border text-xs text-muted-foreground">
            © {new Date().getFullYear()} Oliwer Urbaniak. {t('footer.rights')}.
          </div>
        </div>
      </footer>

      {/* Connection Status Indicator */}
      <ConnectionStatus />
    </div>
  );
}
