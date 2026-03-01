import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Temporadas() {
  const [seasons, setSeasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ name: '', start_date: '', end_date: '', multiplier: 1.0, fixed_price: 0, is_active: true });

  const fetch = () => { api.get('/seasons').then(r => { setSeasons(r.data); setLoading(false); }).catch(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ name: '', start_date: '', end_date: '', multiplier: 1.0, fixed_price: 0, is_active: true }); setDialog('create'); };
  const openEdit = (s) => { setForm({ name: s.name, start_date: s.start_date, end_date: s.end_date, multiplier: s.multiplier, fixed_price: s.fixed_price, is_active: s.is_active }); setDialog(s.id); };

  const handleSave = async () => {
    if (!form.name || !form.start_date || !form.end_date) { toast.error('Complete los campos obligatorios'); return; }
    try {
      if (dialog === 'create') { await api.post('/seasons', form); toast.success('Temporada creada'); }
      else { await api.put(`/seasons/${dialog}`, form); toast.success('Temporada actualizada'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta temporada?')) return;
    try { await api.delete(`/seasons/${id}`); toast.success('Eliminada'); fetch(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-6" data-testid="temporadas-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Temporadas</h1>
          <p className="text-muted-foreground">Alta y baja temporada con multiplicadores de precio</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-season-btn">
          <Plus className="h-4 w-4 mr-2" /> Nueva Temporada
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Fecha Inicio</TableHead>
                <TableHead>Fecha Fin</TableHead>
                <TableHead>Multiplicador</TableHead>
                <TableHead>Precio Fijo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : seasons.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Sin temporadas</TableCell></TableRow>
              ) : seasons.map((s) => (
                <TableRow key={s.id} data-testid={`season-row-${s.id}`}>
                  <TableCell className="font-semibold">{s.name}</TableCell>
                  <TableCell>{s.start_date}</TableCell>
                  <TableCell>{s.end_date}</TableCell>
                  <TableCell>{s.multiplier}x</TableCell>
                  <TableCell>{s.fixed_price > 0 ? `$${s.fixed_price.toLocaleString()}` : '—'}</TableCell>
                  <TableCell>
                    <Badge variant={s.is_active ? 'default' : 'outline'}>{s.is_active ? 'Activa' : 'Inactiva'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(s.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="season-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nueva Temporada' : 'Editar Temporada'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nombre *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} data-testid="season-name-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Fecha Inicio *</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({...form, start_date: e.target.value})} data-testid="season-start-input" /></div>
              <div><Label>Fecha Fin *</Label><Input type="date" value={form.end_date} onChange={(e) => setForm({...form, end_date: e.target.value})} data-testid="season-end-input" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Multiplicador</Label><Input type="number" step="0.1" value={form.multiplier} onChange={(e) => setForm({...form, multiplier: parseFloat(e.target.value) || 1})} data-testid="season-multiplier-input" /></div>
              <div><Label>Precio Fijo (COP)</Label><Input type="number" value={form.fixed_price} onChange={(e) => setForm({...form, fixed_price: parseFloat(e.target.value) || 0})} /></div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm({...form, is_active: v})} data-testid="season-active-switch" />
              <Label>Temporada activa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-season-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
