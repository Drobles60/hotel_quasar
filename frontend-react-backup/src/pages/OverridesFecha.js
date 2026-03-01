import { useState, useEffect } from 'react';
import api, { formatCOP } from '../lib/api';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function OverridesFecha() {
  const [overrides, setOverrides] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ date: '', room_type_id: '', price: 0 });

  const fetch = () => {
    Promise.all([api.get('/date-overrides'), api.get('/room-types')]).then(([or, tr]) => {
      setOverrides(or.data); setRoomTypes(tr.data); setLoading(false);
    }).catch(() => setLoading(false));
  };
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ date: '', room_type_id: roomTypes[0]?.id || '', price: 0 }); setDialog('create'); };
  const openEdit = (o) => { setForm({ date: o.date, room_type_id: o.room_type_id, price: o.price }); setDialog(o.id); };

  const handleSave = async () => {
    if (!form.date || !form.room_type_id || !form.price) { toast.error('Complete todos los campos'); return; }
    try {
      if (dialog === 'create') { await api.post('/date-overrides', form); toast.success('Override creado'); }
      else { await api.put(`/date-overrides/${dialog}`, form); toast.success('Override actualizado'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este override?')) return;
    try { await api.delete(`/date-overrides/${id}`); toast.success('Eliminado'); fetch(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-6" data-testid="overrides-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Overrides de Fecha</h1>
          <p className="text-muted-foreground">Precios especiales para fechas específicas (tienen prioridad sobre temporadas)</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-override-btn">
          <Plus className="h-4 w-4 mr-2" /> Nuevo Override
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Tipo de Habitación</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : overrides.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Sin overrides</TableCell></TableRow>
              ) : overrides.map((o) => (
                <TableRow key={o.id} data-testid={`override-row-${o.id}`}>
                  <TableCell className="font-semibold">{o.date}</TableCell>
                  <TableCell>{o.room_type_name}</TableCell>
                  <TableCell className="font-bold text-primary">{formatCOP(o.price)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(o)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(o.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="override-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nuevo Override' : 'Editar Override'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Fecha *</Label><Input type="date" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} data-testid="override-date-input" /></div>
            <div>
              <Label>Tipo de Habitación *</Label>
              <Select value={form.room_type_id} onValueChange={(v) => setForm({...form, room_type_id: v})}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>{roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Precio (COP) *</Label><Input type="number" value={form.price} onChange={(e) => setForm({...form, price: parseFloat(e.target.value) || 0})} data-testid="override-price-input" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-override-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
