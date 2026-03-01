import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { BedDouble, Users, CalendarCheck, CalendarX, DollarSign, TrendingUp, ArrowRight } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, sub, color }) => (
  <Card className="card-hover" data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}>
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
          <p className="text-3xl font-bold tracking-tight">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="h-5 w-5 text-white" strokeWidth={1.5} />
        </div>
      </div>
    </CardContent>
  </Card>
);

const statusMap = {
  pendiente: { label: 'Pendiente', variant: 'outline' },
  confirmada: { label: 'Confirmada', variant: 'default' },
  en_curso: { label: 'En curso', variant: 'secondary' },
  finalizada: { label: 'Finalizada', variant: 'outline' },
  cancelada: { label: 'Cancelada', variant: 'destructive' },
  no_show: { label: 'No show', variant: 'destructive' },
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then(r => { setStats(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!stats) return <p className="text-center text-muted-foreground py-10">Error cargando datos</p>;

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="font-heading text-4xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Resumen general del hotel</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={BedDouble} label="Total Habitaciones" value={stats.total_rooms} sub={`${stats.available} disponibles`} color="bg-primary" />
        <StatCard icon={Users} label="Ocupación" value={`${stats.occupancy_rate}%`} sub={`${stats.occupied} ocupadas`} color="bg-secondary" />
        <StatCard icon={CalendarCheck} label="Check-ins Hoy" value={stats.today_checkins} sub={`${stats.today_checkouts} check-outs`} color="bg-blue-500" />
        <StatCard icon={DollarSign} label="Ingresos del Mes" value={formatCOP(stats.monthly_revenue)} color="bg-emerald-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="font-heading text-xl">Reservas Recientes</CardTitle>
              <Link to="/reservas" className="text-sm text-primary hover:underline flex items-center gap-1" data-testid="view-all-reservations">
                Ver todas <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.recent_reservations?.length === 0 && (
                <p className="text-muted-foreground text-sm py-4 text-center">Sin reservas recientes</p>
              )}
              {stats.recent_reservations?.slice(0, 6).map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors" data-testid={`recent-reservation-${r.id}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{r.guest_name}</p>
                    <p className="text-xs text-muted-foreground">{r.room_type_name} · {r.check_in} → {r.check_out}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-3">
                    <span className="text-sm font-semibold">{formatCOP(r.total_price)}</span>
                    <Badge variant={statusMap[r.status]?.variant || 'outline'} className="text-xs">
                      {statusMap[r.status]?.label || r.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-xl">Estado de Habitaciones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: 'Disponibles', value: stats.available, color: 'bg-emerald-500' },
              { label: 'Ocupadas', value: stats.occupied, color: 'bg-primary' },
              { label: 'Reservadas', value: stats.reserved, color: 'bg-blue-500' },
              { label: 'Mantenimiento', value: stats.maintenance, color: 'bg-amber-500' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-3 w-3 rounded-full ${item.color}`} />
                  <span className="text-sm">{item.label}</span>
                </div>
                <span className="font-bold text-lg">{item.value}</span>
              </div>
            ))}
            <div className="pt-2">
              <div className="h-3 rounded-full bg-muted overflow-hidden flex">
                {stats.total_rooms > 0 && (
                  <>
                    <div className="bg-emerald-500 transition-all" style={{ width: `${(stats.available / stats.total_rooms) * 100}%` }} />
                    <div className="bg-primary transition-all" style={{ width: `${(stats.occupied / stats.total_rooms) * 100}%` }} />
                    <div className="bg-blue-500 transition-all" style={{ width: `${(stats.reserved / stats.total_rooms) * 100}%` }} />
                    <div className="bg-amber-500 transition-all" style={{ width: `${(stats.maintenance / stats.total_rooms) * 100}%` }} />
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
