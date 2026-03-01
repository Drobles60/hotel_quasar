import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Plus, Edit2, Trash2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function TiposHabitacion() {
  const [types, setTypes] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [amenityDialog, setAmenityDialog] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', base_capacity: 2, image_url: '' });
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  const fetch = () => {
    setLoading(true);
    Promise.all([api.get('/room-types'), api.get('/amenities')]).then(([tr, ar]) => {
      setTypes(tr.data); setAmenities(ar.data); setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ name: '', description: '', base_capacity: 2, image_url: '' }); setDialog('create'); };
  const openEdit = (t) => { setForm({ name: t.name, description: t.description, base_capacity: t.base_capacity, image_url: t.image_url || '' }); setDialog(t.id); };

  const handleSave = async () => {
    if (!form.name) { toast.error('Ingrese un nombre'); return; }
    try {
      if (dialog === 'create') { await api.post('/room-types', form); toast.success('Tipo creado'); }
      else { await api.put(`/room-types/${dialog}`, form); toast.success('Tipo actualizado'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este tipo?')) return;
    try { await api.delete(`/room-types/${id}`); toast.success('Eliminado'); fetch(); }
    catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const openAmenityConfig = async (type) => {
    try {
      const { data } = await api.get(`/room-types/${type.id}/amenities`);
      setSelectedAmenities(data);
      setAmenityDialog(type);
    } catch { setSelectedAmenities([]); setAmenityDialog(type); }
  };

  const saveTypeAmenities = async () => {
    try {
      await api.put(`/room-types/${amenityDialog.id}/amenities`, { amenity_ids: selectedAmenities });
      toast.success('Plantilla de amenities actualizada');
      setAmenityDialog(null); fetch();
    } catch { toast.error('Error al guardar'); }
  };

  return (
    <div className="space-y-6" data-testid="tipos-habitacion-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Tipos de Habitación</h1>
          <p className="text-muted-foreground">{types.length} tipos registrados</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-type-btn">
          <Plus className="h-4 w-4 mr-2" /> Nuevo Tipo
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Capacidad</TableHead>
                <TableHead>Amenities</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : types.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Sin tipos</TableCell></TableRow>
              ) : types.map((t) => (
                <TableRow key={t.id} data-testid={`type-row-${t.id}`}>
                  <TableCell>
                    <div><p className="font-semibold">{t.name}</p><p className="text-xs text-muted-foreground line-clamp-1">{t.description}</p></div>
                  </TableCell>
                  <TableCell>{t.base_capacity} personas</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {t.amenities?.slice(0, 3).map(a => <Badge key={a.id} variant="outline" className="text-xs">{a.name}</Badge>)}
                      {t.amenities?.length > 3 && <Badge variant="outline" className="text-xs">+{t.amenities.length - 3}</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openAmenityConfig(t)} data-testid={`config-amenities-${t.id}`}><Sparkles className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)} data-testid={`edit-type-${t.id}`}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(t.id)} data-testid={`delete-type-${t.id}`}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="type-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nuevo Tipo' : 'Editar Tipo'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nombre *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} data-testid="type-name-input" /></div>
            <div><Label>Descripción</Label><Textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} data-testid="type-desc-input" /></div>
            <div><Label>Capacidad Base</Label><Input type="number" value={form.base_capacity} onChange={(e) => setForm({...form, base_capacity: parseInt(e.target.value) || 1})} /></div>
            <div><Label>URL Imagen</Label><Input value={form.image_url} onChange={(e) => setForm({...form, image_url: e.target.value})} placeholder="https://..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-type-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Amenity Template Dialog */}
      <Dialog open={!!amenityDialog} onOpenChange={(o) => !o && setAmenityDialog(null)}>
        <DialogContent className="max-w-lg" data-testid="amenity-template-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Amenities - {amenityDialog?.name}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Seleccione los amenities predeterminados para este tipo de habitación</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto">
            {amenities.map((am) => (
              <div key={am.id} className="flex items-center gap-2 p-2 rounded-lg border" data-testid={`template-amenity-${am.id}`}>
                <Checkbox checked={selectedAmenities.includes(am.id)}
                  onCheckedChange={(checked) => setSelectedAmenities(prev => checked ? [...prev, am.id] : prev.filter(a => a !== am.id))} />
                <span className="text-sm">{am.name}</span>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAmenityDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={saveTypeAmenities} className="rounded-full" data-testid="save-template-btn">Guardar Plantilla</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
