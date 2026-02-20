import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Plus, Search, Edit2, Trash2, CheckCircle, XCircle, LogIn, LogOut, Receipt, Eye } from 'lucide-react';
import { toast } from 'sonner';

const statusMap = {
  pendiente: { label: 'Pendiente', style: 'bg-amber-100 text-amber-700' },
  confirmada: { label: 'Confirmada', style: 'bg-blue-100 text-blue-700' },
  en_curso: { label: 'En curso', style: 'bg-emerald-100 text-emerald-700' },
  finalizada: { label: 'Finalizada', style: 'bg-slate-100 text-slate-600' },
  cancelada: { label: 'Cancelada', style: 'bg-red-100 text-red-700' },
  no_show: { label: 'No show', style: 'bg-red-100 text-red-700' },
};

export default function Reservas() {
  const [reservations, setReservations] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [statusDialog, setStatusDialog] = useState(null);
  const [form, setForm] = useState({
    guest_name: '', guest_email: '', guest_phone: '', guest_document_type: 'CC', guest_document_number: '',
    room_type_id: '', room_id: '', check_in: '', check_out: '', notes: '', total_price: 0,
  });
  const [newStatus, setNewStatus] = useState('');
  const [assignRoom, setAssignRoom] = useState('');

  const fetchReservations = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    api.get(`/reservations?${params.toString()}`).then(r => {
      setReservations(r.data.items); setTotal(r.data.total); setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchReservations();
    api.get('/room-types').then(r => setRoomTypes(r.data)).catch(() => {});
    api.get('/rooms?status=disponible').then(r => setRooms(r.data.items || [])).catch(() => {});
  }, []);

  const openCreate = () => {
    setForm({ guest_name: '', guest_email: '', guest_phone: '', guest_document_type: 'CC', guest_document_number: '', room_type_id: roomTypes[0]?.id || '', room_id: '', check_in: '', check_out: '', notes: '', total_price: 0 });
    setDialog('create');
  };

  const handleSave = async () => {
    if (!form.guest_name || !form.room_type_id || !form.check_in || !form.check_out) { toast.error('Complete los campos obligatorios'); return; }
    try {
      if (dialog === 'create') { await api.post('/reservations', form); toast.success('Reserva creada'); }
      else { await api.put(`/reservations/${dialog}`, form); toast.success('Reserva actualizada'); }
      setDialog(null); fetchReservations();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const openStatusDialog = (res, status) => { setStatusDialog(res); setNewStatus(status); setAssignRoom(''); };

  const handleStatusChange = async () => {
    try {
      await api.put(`/reservations/${statusDialog.id}/status`, { status: newStatus, room_id: assignRoom });
      toast.success(`Estado actualizado a: ${statusMap[newStatus]?.label || newStatus}`);
      setStatusDialog(null); fetchReservations();
      api.get('/rooms?status=disponible').then(r => setRooms(r.data.items || [])).catch(() => {});
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta reserva?')) return;
    try { await api.delete(`/reservations/${id}`); toast.success('Eliminada'); fetchReservations(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-6" data-testid="reservas-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Reservas</h1>
          <p className="text-muted-foreground">{total} reservas registradas</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-reservation-btn">
          <Plus className="h-4 w-4 mr-2" /> Nueva Reserva
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por nombre o email..." className="pl-9" value={search}
                onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchReservations()} data-testid="search-reservations" />
            </div>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {Object.entries(statusMap).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchReservations} className="rounded-full">Filtrar</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Huésped</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Habitación</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : reservations.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Sin reservas</TableCell></TableRow>
              ) : reservations.map((r) => (
                <TableRow key={r.id} data-testid={`reservation-row-${r.id}`}>
                  <TableCell>
                    <div><p className="font-semibold text-sm">{r.guest_name}</p><p className="text-xs text-muted-foreground">{r.guest_email}</p></div>
                  </TableCell>
                  <TableCell className="text-sm">{r.room_type_name}</TableCell>
                  <TableCell className="text-sm font-medium">{r.room_number}</TableCell>
                  <TableCell className="text-sm">{r.check_in}</TableCell>
                  <TableCell className="text-sm">{r.check_out}</TableCell>
                  <TableCell className="font-bold text-sm">{formatCOP(r.total_price)}</TableCell>
                  <TableCell><Badge className={`${statusMap[r.status]?.style || ''} border-0 text-xs`}>{statusMap[r.status]?.label || r.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-0.5 flex-wrap">
                      {r.status === 'pendiente' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Confirmar" onClick={() => openStatusDialog(r, 'confirmada')} data-testid={`confirm-res-${r.id}`}><CheckCircle className="h-3.5 w-3.5 text-blue-600" /></Button>
                      )}
                      {r.status === 'confirmada' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Check-in" onClick={() => openStatusDialog(r, 'en_curso')} data-testid={`checkin-res-${r.id}`}><LogIn className="h-3.5 w-3.5 text-emerald-600" /></Button>
                      )}
                      {r.status === 'en_curso' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Check-out" onClick={() => openStatusDialog(r, 'finalizada')} data-testid={`checkout-res-${r.id}`}><LogOut className="h-3.5 w-3.5 text-slate-600" /></Button>
                      )}
                      {['pendiente', 'confirmada'].includes(r.status) && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Cancelar" onClick={() => openStatusDialog(r, 'cancelada')} data-testid={`cancel-res-${r.id}`}><XCircle className="h-3.5 w-3.5 text-red-600" /></Button>
                      )}
                      <Link to={`/facturacion/${r.id}`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Factura" data-testid={`invoice-res-${r.id}`}><Receipt className="h-3.5 w-3.5" /></Button>
                      </Link>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create dialog */}
      <Dialog open={dialog === 'create'} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-lg" data-testid="reservation-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Nueva Reserva</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Nombre *</Label><Input value={form.guest_name} onChange={(e) => setForm({...form, guest_name: e.target.value})} data-testid="res-guest-name" /></div>
              <div><Label>Email</Label><Input value={form.guest_email} onChange={(e) => setForm({...form, guest_email: e.target.value})} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Teléfono</Label><Input value={form.guest_phone} onChange={(e) => setForm({...form, guest_phone: e.target.value})} /></div>
              <div><Label>Documento</Label><Input value={form.guest_document_number} onChange={(e) => setForm({...form, guest_document_number: e.target.value})} /></div>
            </div>
            <div>
              <Label>Tipo de Habitación *</Label>
              <Select value={form.room_type_id} onValueChange={(v) => setForm({...form, room_type_id: v})}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>{roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Check-in *</Label><Input type="date" value={form.check_in} onChange={(e) => setForm({...form, check_in: e.target.value})} data-testid="res-checkin" /></div>
              <div><Label>Check-out *</Label><Input type="date" value={form.check_out} onChange={(e) => setForm({...form, check_out: e.target.value})} data-testid="res-checkout" /></div>
            </div>
            <div><Label>Notas</Label><Input value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-reservation-btn">Crear Reserva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status change dialog */}
      <Dialog open={!!statusDialog} onOpenChange={(o) => !o && setStatusDialog(null)}>
        <DialogContent data-testid="status-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {newStatus === 'confirmada' && 'Confirmar Reserva'}
              {newStatus === 'en_curso' && 'Registrar Check-in'}
              {newStatus === 'finalizada' && 'Registrar Check-out'}
              {newStatus === 'cancelada' && 'Cancelar Reserva'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Huésped: <strong>{statusDialog?.guest_name}</strong></p>
            {newStatus === 'confirmada' && (
              <div>
                <Label>Asignar Habitación</Label>
                <Select value={assignRoom} onValueChange={setAssignRoom}>
                  <SelectTrigger data-testid="assign-room-select"><SelectValue placeholder="Seleccionar habitación" /></SelectTrigger>
                  <SelectContent>
                    {rooms.filter(r => !statusDialog?.room_type_id || r.room_type_id === statusDialog.room_type_id).map(r => (
                      <SelectItem key={r.id} value={r.id}>Hab. {r.number} (Piso {r.floor})</SelectItem>
                    ))}
                    {rooms.filter(r => !statusDialog?.room_type_id || r.room_type_id === statusDialog.room_type_id).length === 0 && (
                      <SelectItem value="none" disabled>Sin habitaciones disponibles</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
            {newStatus === 'cancelada' && <p className="text-sm text-destructive">Esta acción liberará la habitación asignada (si aplica).</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleStatusChange} className="rounded-full" data-testid="confirm-status-btn">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
