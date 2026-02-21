import { useState, useEffect } from 'react';
import api, { formatCOP } from '../lib/api';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Edit2, Trash2, Package, Coffee, UtensilsCrossed, Shirt, Car } from 'lucide-react';
import { toast } from 'sonner';

const categories = [
  { value: 'minibar', label: 'Minibar', icon: Coffee },
  { value: 'restaurante', label: 'Restaurante', icon: UtensilsCrossed },
  { value: 'lavanderia', label: 'Lavandería', icon: Shirt },
  { value: 'room_service', label: 'Room Service', icon: Package },
  { value: 'otros', label: 'Otros', icon: Car },
];

const catIconMap = { minibar: Coffee, restaurante: UtensilsCrossed, lavanderia: Shirt, room_service: Package, otros: Car };

export default function Productos() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'minibar', price: 0, description: '', is_active: true });

  const fetch = () => {
    api.get('/products?active_only=false').then(r => { setProducts(r.data); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ name: '', category: 'minibar', price: 0, description: '', is_active: true }); setDialog('create'); };
  const openEdit = (p) => { setForm({ name: p.name, category: p.category, price: p.price, description: p.description, is_active: p.is_active }); setDialog(p.id); };

  const handleSave = async () => {
    if (!form.name || !form.price) { toast.error('Complete nombre y precio'); return; }
    try {
      if (dialog === 'create') { await api.post('/products', form); toast.success('Producto creado'); }
      else { await api.put(`/products/${dialog}`, form); toast.success('Producto actualizado'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try { await api.delete(`/products/${id}`); toast.success('Eliminado'); fetch(); } catch { toast.error('Error'); }
  };

  const grouped = {};
  products.forEach(p => {
    if (!grouped[p.category]) grouped[p.category] = [];
    grouped[p.category].push(p);
  });

  return (
    <div className="space-y-6" data-testid="productos-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Productos y Servicios</h1>
          <p className="text-muted-foreground">{products.length} productos en catálogo</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-product-btn">
          <Plus className="h-4 w-4 mr-2" /> Nuevo Producto
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
      ) : (
        <div className="space-y-6">
          {categories.map(cat => {
            const items = grouped[cat.value] || [];
            if (items.length === 0) return null;
            const CatIcon = cat.icon;
            return (
              <Card key={cat.value}>
                <div className="p-4 border-b bg-muted/30">
                  <div className="flex items-center gap-2">
                    <CatIcon className="h-5 w-5 text-primary" />
                    <h2 className="font-heading text-lg font-semibold">{cat.label}</h2>
                    <Badge variant="outline" className="ml-2">{items.length}</Badge>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Precio</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((p) => (
                        <TableRow key={p.id} data-testid={`product-row-${p.id}`} className={!p.is_active ? 'opacity-50' : ''}>
                          <TableCell className="font-semibold">{p.name}</TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{p.description}</TableCell>
                          <TableCell className="font-bold text-primary">{formatCOP(p.price)}</TableCell>
                          <TableCell><Badge variant={p.is_active ? 'default' : 'outline'}>{p.is_active ? 'Activo' : 'Inactivo'}</Badge></TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}><Edit2 className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent data-testid="product-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">{dialog === 'create' ? 'Nuevo Producto' : 'Editar Producto'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nombre *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} data-testid="product-name-input" /></div>
            <div>
              <Label>Categoría</Label>
              <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Precio (COP) *</Label><Input type="number" value={form.price} onChange={(e) => setForm({...form, price: parseFloat(e.target.value) || 0})} data-testid="product-price-input" /></div>
            <div><Label>Descripción</Label><Input value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} /></div>
            <div className="flex items-center gap-3">
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm({...form, is_active: v})} data-testid="product-active-switch" />
              <Label>Producto activo</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-product-btn">Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
