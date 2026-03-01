import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const categories = ['general', 'baño', 'dormitorio', 'entretenimiento', 'confort', 'servicios', 'seguridad', 'vistas'];

export default function AmenitiesPage() {
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ name: '', icon: 'star', category: 'general', description: '' });

  const fetch = () => { api.get('/amenities').then(r => { setAmenities(r.data); setLoading(false); }).catch(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ name: '', icon: 'star', category: 'general', description: '' }); setDialog('create'); };
  const openEdit = (a) => { setForm({ name: a.name, icon: a.icon, category: a.category, description: a.description }); setDialog(a.id); };

  const handleSave = async () => {
    if (!form.name) { toast.error('Ingrese un nombre'); return; }
    try {
      if (dialog === 'create') { await api.post('/amenities', form); toast.success('Amenity creado'); }
      else { await api.put(`/amenities/${dialog}`, form); toast.success('Amenity actualizado'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este amenity?')) return;
    try { await api.delete(`/amenities/${id}`); toast.success('Eliminado'); fetch(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-6" data-testid="amenities-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Amenities</h1>
          <p className="text-muted-foreground">{amenities.length} amenities registrados</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-amenity-btn">
          <Plus className="h-4 w-4 mr-2" /> Nuevo Amenity
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : amenities.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Sin amenities</TableCell></TableRow>
              ) : amenities.map((a) => (
                <TableRow key={a.id} data-testid={`amenity-row-${a.id}`}>
                  <TableCell className="font-semibold">{a.name}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{a.category}</Badge></TableCell>
                  <TableCell className="text-muted-foreground text-sm max-w-xs truncate">{a.description}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(a)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(a.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="amenity-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nuevo Amenity' : 'Editar Amenity'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nombre *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} data-testid="amenity-name-input" /></div>
            <div>
              <Label>Categoría</Label>
              <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Icono (lucide)</Label><Input value={form.icon} onChange={(e) => setForm({...form, icon: e.target.value})} placeholder="star, wifi, bath..." /></div>
            <div><Label>Descripción</Label><Input value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-amenity-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
