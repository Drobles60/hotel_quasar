import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { RoomDrawer } from '../components/RoomDrawer';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import {
  BedDouble, User, CheckCircle, Clock, Sparkles, Wrench, Search, Plus,
  LayoutGrid, Layers
} from 'lucide-react';
import { toast } from 'sonner';

const statusConfig = {
  disponible: { color: 'bg-emerald-500', lightBg: 'bg-emerald-50', ring: 'ring-emerald-200', text: 'text-emerald-700', dotColor: 'bg-emerald-500', label: 'Disponible', icon: CheckCircle },
  reservada: { color: 'bg-amber-500', lightBg: 'bg-amber-50', ring: 'ring-amber-200', text: 'text-amber-700', dotColor: 'bg-amber-500', label: 'Reservada', icon: Clock },
  ocupada: { color: 'bg-red-500', lightBg: 'bg-red-50', ring: 'ring-red-200', text: 'text-red-700', dotColor: 'bg-red-500', label: 'Ocupada', icon: User },
  limpieza: { color: 'bg-blue-500', lightBg: 'bg-blue-50', ring: 'ring-blue-200', text: 'text-blue-700', dotColor: 'bg-blue-500', label: 'Limpieza', icon: Sparkles },
  mantenimiento: { color: 'bg-purple-500', lightBg: 'bg-purple-50', ring: 'ring-purple-200', text: 'text-purple-700', dotColor: 'bg-purple-500', label: 'Mantenimiento', icon: Wrench },
};

function RoomCard({ room, onClick }) {
  const sc = statusConfig[room.status] || statusConfig.disponible;
  const StatusIcon = sc.icon;

  return (
    <div
      onClick={() => onClick(room)}
      className={`group relative cursor-pointer rounded-2xl border bg-card shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden`}
      data-testid={`room-card-${room.number}`}
    >
      {/* Color bar */}
      <div className={`h-1.5 ${sc.color}`} />

      <div className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`h-12 w-12 rounded-xl ${sc.lightBg} flex items-center justify-center`}>
              <span className="text-lg font-bold ${sc.text}">{room.number}</span>
            </div>
            <div>
              <p className="font-bold text-base">{room.number}</p>
              <p className="text-xs text-muted-foreground">{room.room_type?.name || 'Sin tipo'}</p>
            </div>
          </div>
          <BedDouble className="h-5 w-5 text-muted-foreground/30" strokeWidth={1.5} />
        </div>

        {/* Info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Piso {room.floor}</span>
          <span>Cap. {room.capacity}</span>
        </div>

        {/* Guest info */}
        {room.current_guest && (
          <div className="flex items-center gap-1.5 text-xs bg-muted/50 rounded-lg px-2 py-1.5">
            <User className="h-3 w-3 text-muted-foreground" />
            <span className="truncate font-medium">{room.current_guest}</span>
          </div>
        )}

        {/* Status */}
        <div className="flex items-center gap-2">
          <div className={`h-2.5 w-2.5 rounded-full ${sc.dotColor} ${room.status === 'ocupada' ? 'animate-pulse' : ''}`} />
          <span className={`text-xs font-semibold ${sc.text}`}>{sc.label}</span>
        </div>
      </div>
    </div>
  );
}

export default function Habitaciones() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rooms, setRooms] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [floorFilter, setFloorFilter] = useState('todos');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createDialog, setCreateDialog] = useState(false);
  const [createForm, setCreateForm] = useState({ number: '', floor: 1, room_type_id: '', capacity: 2, status: 'disponible', notes: '' });

  const fetchRooms = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '200' });
    if (search) params.set('search', search);
    if (statusFilter !== 'todos') params.set('status', statusFilter);
    if (typeFilter !== 'todos') params.set('room_type_id', typeFilter);
    api.get(`/rooms?${params.toString()}`).then(r => {
      let items = r.data.items;
      if (floorFilter !== 'todos') items = items.filter(rm => rm.floor === parseInt(floorFilter));
      setRooms(items); setTotal(r.data.total); setLoading(false);
    }).catch(() => setLoading(false));
  }, [search, statusFilter, floorFilter, typeFilter]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);
  useEffect(() => { api.get('/room-types').then(r => setRoomTypes(r.data)).catch(() => {}); }, []);

  const openRoom = (room) => { setSelectedRoom(room); setDrawerOpen(true); };
  const closeDrawer = () => { setDrawerOpen(false); setTimeout(() => setSelectedRoom(null), 300); };
  const handleRoomUpdate = () => { fetchRooms(); closeDrawer(); };

  const handleCreate = async () => {
    if (!createForm.number || !createForm.room_type_id) { toast.error('Complete los campos obligatorios'); return; }
    try {
      await api.post('/rooms', createForm);
      toast.success('Habitación creada');
      setCreateDialog(false); fetchRooms();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  // Stats
  const stats = Object.entries(statusConfig).map(([key, cfg]) => ({
    key, ...cfg, count: rooms.filter(r => r.status === key).length
  }));
  const floors = [...new Set(rooms.map(r => r.floor))].sort();

  const filteredRooms = rooms;

  return (
    <div className="space-y-6" data-testid="habitaciones-board">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight flex items-center gap-3">
            <LayoutGrid className="h-8 w-8 text-primary" strokeWidth={1.5} />
            Tablero de Habitaciones
          </h1>
          <p className="text-muted-foreground mt-1">{total} habitaciones registradas</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { setCreateForm({ number: '', floor: 1, room_type_id: roomTypes[0]?.id || '', capacity: 2, status: 'disponible', notes: '' }); setCreateDialog(true); }}
            className="rounded-full" data-testid="create-room-btn">
            <Plus className="h-4 w-4 mr-2" /> Nueva Habitación
          </Button>
        )}
      </div>

      {/* Stats pills */}
      <div className="flex flex-wrap gap-2" data-testid="status-pills">
        <Button variant={statusFilter === 'todos' ? 'default' : 'outline'} size="sm" className="rounded-full gap-2"
          onClick={() => { setStatusFilter('todos'); fetchRooms(); }} data-testid="filter-todos">
          Todos <Badge variant="secondary" className="ml-1 bg-white/20">{total}</Badge>
        </Button>
        {stats.map(s => (
          <Button key={s.key} variant={statusFilter === s.key ? 'default' : 'outline'} size="sm"
            className={`rounded-full gap-2 ${statusFilter === s.key ? s.color + ' text-white border-0 hover:opacity-90' : ''}`}
            onClick={() => { setStatusFilter(s.key); fetchRooms(); }}
            data-testid={`filter-${s.key}`}>
            <div className={`h-2.5 w-2.5 rounded-full ${statusFilter === s.key ? 'bg-white' : s.dotColor}`} />
            {s.label} <Badge variant="secondary" className={`ml-0.5 ${statusFilter === s.key ? 'bg-white/20 text-white' : ''}`}>{s.count}</Badge>
          </Button>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por número..." className="pl-9 rounded-xl" value={search}
                onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchRooms()} data-testid="search-input" />
            </div>
            <Select value={floorFilter} onValueChange={(v) => { setFloorFilter(v); }}>
              <SelectTrigger className="w-full sm:w-36 rounded-xl" data-testid="floor-filter">
                <Layers className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Piso" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los pisos</SelectItem>
                {floors.map(f => <SelectItem key={f} value={String(f)}>Piso {f}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); }}>
              <SelectTrigger className="w-full sm:w-48 rounded-xl" data-testid="type-filter">
                <BedDouble className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los tipos</SelectItem>
                {roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchRooms} className="rounded-xl" data-testid="apply-filters-btn">Filtrar</Button>
          </div>
        </CardContent>
      </Card>

      {/* Room Cards Grid */}
      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
      ) : filteredRooms.length === 0 ? (
        <div className="text-center py-20">
          <BedDouble className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">Sin habitaciones con los filtros seleccionados</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4" data-testid="rooms-grid">
          {filteredRooms.map(room => (
            <RoomCard key={room.id} room={room} onClick={openRoom} />
          ))}
        </div>
      )}

      {/* Room Drawer */}
      <RoomDrawer room={selectedRoom} open={drawerOpen} onClose={closeDrawer} onRoomUpdate={handleRoomUpdate} />

      {/* Create Room Dialog */}
      <Dialog open={createDialog} onOpenChange={setCreateDialog}>
        <DialogContent data-testid="create-room-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Nueva Habitación</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Número *</Label><Input value={createForm.number} onChange={(e) => setCreateForm({...createForm, number: e.target.value})} data-testid="room-number-input" /></div>
              <div><Label>Piso</Label><Input type="number" value={createForm.floor} onChange={(e) => setCreateForm({...createForm, floor: parseInt(e.target.value) || 1})} /></div>
            </div>
            <div>
              <Label>Tipo *</Label>
              <Select value={createForm.room_type_id} onValueChange={(v) => setCreateForm({...createForm, room_type_id: v})}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>{roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Capacidad</Label><Input type="number" value={createForm.capacity} onChange={(e) => setCreateForm({...createForm, capacity: parseInt(e.target.value) || 1})} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleCreate} className="rounded-full" data-testid="save-room-btn">Crear</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
