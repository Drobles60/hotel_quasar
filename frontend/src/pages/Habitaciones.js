import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, Search, Eye, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const statusStyles = {
  disponible: 'bg-emerald-100 text-emerald-700',
  reservada: 'bg-blue-100 text-blue-700',
  ocupada: 'bg-primary/15 text-primary',
  limpieza: 'bg-amber-100 text-amber-700',
  mantenimiento: 'bg-red-100 text-red-700',
};

export default function Habitaciones() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomTypes, setRoomTypes] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ number: '', floor: 1, room_type_id: '', capacity: 2, status: 'disponible', notes: '' });

  const isAdmin = user?.role === 'admin';

  const fetchRooms = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    api.get(`/rooms?${params.toString()}`).then(r => {
      setRooms(r.data.items); setTotal(r.data.total); setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchRooms(); api.get('/room-types').then(r => setRoomTypes(r.data)).catch(() => {}); }, []);

  const openCreate = () => {
    setForm({ number: '', floor: 1, room_type_id: roomTypes[0]?.id || '', capacity: 2, status: 'disponible', notes: '' });
    setDialog('create');
  };

  const openEdit = (room) => {
    setForm({ number: room.number, floor: room.floor, room_type_id: room.room_type_id, capacity: room.capacity, status: room.status, notes: room.notes || '' });
    setDialog(room.id);
  };

  const handleSave = async () => {
    if (!form.number || !form.room_type_id) { toast.error('Complete los campos obligatorios'); return; }
    try {
      if (dialog === 'create') {
        await api.post('/rooms', form);
        toast.success('Habitación creada');
      } else {
        await api.put(`/rooms/${dialog}`, form);
        toast.success('Habitación actualizada');
      }
      setDialog(null); fetchRooms();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error al guardar'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta habitación?')) return;
    try { await api.delete(`/rooms/${id}`); toast.success('Eliminada'); fetchRooms(); }
    catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  return (
    <div className="space-y-6" data-testid="habitaciones-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Habitaciones</h1>
          <p className="text-muted-foreground">{total} habitaciones registradas</p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate} className="rounded-full" data-testid="create-room-btn">
            <Plus className="h-4 w-4 mr-2" /> Nueva Habitación
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por número..." className="pl-9" value={search}
                onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchRooms()} data-testid="search-rooms" />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); }}>
              <SelectTrigger className="w-full sm:w-44" data-testid="status-filter">
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="disponible">Disponible</SelectItem>
                <SelectItem value="reservada">Reservada</SelectItem>
                <SelectItem value="ocupada">Ocupada</SelectItem>
                <SelectItem value="limpieza">Limpieza</SelectItem>
                <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchRooms} className="rounded-full" data-testid="apply-filter-btn">Filtrar</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Piso</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Capacidad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : rooms.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Sin habitaciones</TableCell></TableRow>
              ) : rooms.map((room) => (
                <TableRow key={room.id} data-testid={`room-row-${room.number}`}>
                  <TableCell className="font-bold">{room.number}</TableCell>
                  <TableCell>{room.floor}</TableCell>
                  <TableCell>{room.room_type?.name || '—'}</TableCell>
                  <TableCell>{room.capacity}</TableCell>
                  <TableCell>
                    <Badge className={`${statusStyles[room.status] || ''} border-0`}>
                      {room.status.charAt(0).toUpperCase() + room.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/habitaciones/${room.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`view-room-${room.number}`}><Eye className="h-4 w-4" /></Button>
                      </Link>
                      {isAdmin && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(room)} data-testid={`edit-room-${room.number}`}><Edit2 className="h-4 w-4" /></Button>}
                      {isAdmin && <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(room.id)} data-testid={`delete-room-${room.number}`}><Trash2 className="h-4 w-4" /></Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="room-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nueva Habitación' : 'Editar Habitación'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Número *</Label><Input value={form.number} onChange={(e) => setForm({...form, number: e.target.value})} data-testid="room-number-input" /></div>
              <div><Label>Piso</Label><Input type="number" value={form.floor} onChange={(e) => setForm({...form, floor: parseInt(e.target.value) || 1})} data-testid="room-floor-input" /></div>
            </div>
            <div>
              <Label>Tipo de Habitación *</Label>
              <Select value={form.room_type_id} onValueChange={(v) => setForm({...form, room_type_id: v})}>
                <SelectTrigger data-testid="room-type-select"><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger>
                <SelectContent>{roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Capacidad</Label><Input type="number" value={form.capacity} onChange={(e) => setForm({...form, capacity: parseInt(e.target.value) || 1})} data-testid="room-capacity-input" /></div>
              <div>
                <Label>Estado</Label>
                <Select value={form.status} onValueChange={(v) => setForm({...form, status: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="disponible">Disponible</SelectItem>
                    <SelectItem value="reservada">Reservada</SelectItem>
                    <SelectItem value="ocupada">Ocupada</SelectItem>
                    <SelectItem value="limpieza">Limpieza</SelectItem>
                    <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-room-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
