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

export default function Tarifas() {
  const [rates, setRates] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ room_type_id: '', base_price: 0, weekend_price: 0 });

  const fetch = () => {
    Promise.all([api.get('/rates'), api.get('/room-types')]).then(([rr, tr]) => {
      setRates(rr.data); setRoomTypes(tr.data); setLoading(false);
    }).catch(() => setLoading(false));
  };
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ room_type_id: roomTypes[0]?.id || '', base_price: 0, weekend_price: 0 }); setDialog('create'); };
  const openEdit = (r) => { setForm({ room_type_id: r.room_type_id, base_price: r.base_price, weekend_price: r.weekend_price }); setDialog(r.id); };

  const handleSave = async () => {
    if (!form.room_type_id || !form.base_price) { toast.error('Complete los campos'); return; }
    try {
      if (dialog === 'create') { await api.post('/rates', form); toast.success('Tarifa creada'); }
      else { await api.put(`/rates/${dialog}`, form); toast.success('Tarifa actualizada'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta tarifa?')) return;
    try { await api.delete(`/rates/${id}`); toast.success('Eliminada'); fetch(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-6" data-testid="tarifas-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Tarifas</h1>
          <p className="text-muted-foreground">Configuración de precios base por tipo de habitación</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-rate-btn">
          <Plus className="h-4 w-4 mr-2" /> Nueva Tarifa
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo de Habitación</TableHead>
                <TableHead>Precio Base / Noche</TableHead>
                <TableHead>Precio Fin de Semana</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : rates.map((r) => (
                <TableRow key={r.id} data-testid={`rate-row-${r.id}`}>
                  <TableCell className="font-semibold">{r.room_type_name}</TableCell>
                  <TableCell className="font-bold text-primary">{formatCOP(r.base_price)}</TableCell>
                  <TableCell>{formatCOP(r.weekend_price)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(r)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="rate-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nueva Tarifa' : 'Editar Tarifa'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tipo de Habitación *</Label>
              <Select value={form.room_type_id} onValueChange={(v) => setForm({...form, room_type_id: v})}>
                <SelectTrigger data-testid="rate-type-select"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>{roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Precio Base por Noche (COP) *</Label><Input type="number" value={form.base_price} onChange={(e) => setForm({...form, base_price: parseFloat(e.target.value) || 0})} data-testid="rate-base-input" /></div>
            <div><Label>Precio Fin de Semana (COP)</Label><Input type="number" value={form.weekend_price} onChange={(e) => setForm({...form, weekend_price: parseFloat(e.target.value) || 0})} data-testid="rate-weekend-input" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-rate-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
