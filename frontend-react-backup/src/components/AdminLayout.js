import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import {
  LayoutDashboard, BedDouble, Building2, Sparkles, DollarSign,
  CalendarRange, CalendarClock, BookOpen, Receipt, Settings,
  Menu, LogOut, ChevronRight, Hotel, Package
} from 'lucide-react';

const navGroups = [
  {
    label: 'Principal',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ]
  },
  {
    label: 'Habitaciones',
    items: [
      { to: '/habitaciones', label: 'Tablero', icon: BedDouble },
      { to: '/tipos-habitacion', label: 'Tipos', icon: Building2 },
      { to: '/amenities', label: 'Amenities', icon: Sparkles },
      { to: '/productos', label: 'Productos', icon: Package },
    ]
  },
  {
    label: 'Precios',
    items: [
      { to: '/tarifas', label: 'Tarifas', icon: DollarSign },
      { to: '/temporadas', label: 'Temporadas', icon: CalendarRange },
      { to: '/overrides-fecha', label: 'Overrides Fecha', icon: CalendarClock },
    ]
  },
  {
    label: 'Operaciones',
    items: [
      { to: '/reservas', label: 'Reservas', icon: BookOpen },
    ]
  },
  {
    label: 'Sistema',
    items: [
      { to: '/configuracion', label: 'Configuración', icon: Settings },
    ]
  },
];

function NavContent({ onClose }) {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <Link to="/dashboard" className="flex items-center gap-3" onClick={onClose}>
          <Hotel className="h-8 w-8 text-primary" strokeWidth={1.5} />
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground tracking-tight">Casa Alma</h2>
            <p className="text-xs text-muted-foreground tracking-wide uppercase">Hotel Management</p>
          </div>
        </Link>
      </div>

      <Separator />

      <ScrollArea className="flex-1 px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-3 mb-2 text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              {group.label}
            </p>
            {group.items.map((item) => {
              const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  data-testid={`nav-${item.to.slice(1)}`}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 mb-0.5 group ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{item.label}</span>
                  {isActive && <ChevronRight className="h-3 w-3 ml-auto" />}
                </Link>
              );
            })}
          </div>
        ))}
      </ScrollArea>

      <Separator />

      <div className="p-4">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-sm font-bold text-primary">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role === 'admin' ? 'Administrador' : 'Recepción'}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
          onClick={() => { logout(); onClose?.(); }}
          data-testid="logout-btn"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.5} />
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r bg-card fixed inset-y-0 left-0 z-30">
        <NavContent />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-72">
          <NavContent onClose={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <main className="flex-1 lg:ml-64 min-h-screen">
        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b bg-card sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>
            <span className="font-heading font-bold text-lg">Casa Alma</span>
          </div>
        </header>

        <div className="p-4 md:p-8 lg:p-12 animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
