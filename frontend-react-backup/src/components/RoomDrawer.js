import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Sheet, SheetContent } from './ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import {
  BedDouble, User, CalendarDays, X, CheckCircle, Clock, Sparkles, Wrench,
  ShoppingCart, ClipboardList, Receipt, CreditCard, Plus, Trash2, Banknote,
  Wallet, DollarSign, Download, Coffee, UtensilsCrossed, Shirt, Package, Car
} from 'lucide-react';
import { toast } from 'sonner';

const statusConfig = {
  disponible: { color: 'bg-emerald-500', lightBg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Disponible', icon: CheckCircle },
  reservada: { color: 'bg-amber-500', lightBg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Reservada', icon: Clock },
  ocupada: { color: 'bg-red-500', lightBg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Ocupada', icon: User },
  limpieza: { color: 'bg-blue-500', lightBg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: 'Limpieza', icon: Sparkles },
  mantenimiento: { color: 'bg-purple-500', lightBg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', label: 'Mantenimiento', icon: Wrench },
};

const catIcons = { minibar: Coffee, restaurante: UtensilsCrossed, lavanderia: Shirt, room_service: Package, otros: Car };

const hkStatusConfig = {
  pendiente: { label: 'Pendiente', color: 'bg-amber-100 text-amber-700' },
  en_proceso: { label: 'En Proceso', color: 'bg-blue-100 text-blue-700' },
  finalizado: { label: 'Finalizado', color: 'bg-emerald-100 text-emerald-700' },
};

// ===== TAB: RESUMEN =====
function TabResumen({ room, onStatusChange }) {
  const sc = statusConfig[room.status] || statusConfig.disponible;
  const StatusIcon = sc.icon;
  const res = room.current_reservation;

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-resumen">
      <div className={`rounded-xl p-4 ${sc.lightBg} ${sc.border} border`}>
        <div className="flex items-center gap-3 mb-3">
          <div className={`h-10 w-10 rounded-full ${sc.color} flex items-center justify-center`}>
            <StatusIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className={`font-bold text-lg ${sc.text}`}>{sc.label}</p>
            <p className="text-sm text-muted-foreground">Hab. {room.number} · Piso {room.floor}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-muted-foreground">Tipo</span><p className="font-medium">{room.room_type?.name || '—'}</p></div>
          <div><span className="text-muted-foreground">Capacidad</span><p className="font-medium">{room.capacity} personas</p></div>
        </div>
      </div>

      {res && (
        <div className="rounded-xl border p-4 space-y-2">
          <div className="flex items-center gap-2 mb-2"><User className="h-4 w-4 text-primary" /><span className="font-semibold text-sm">Huésped Actual</span></div>
          <p className="font-bold">{res.guest_name}</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-muted-foreground" /><span>In: {res.check_in}</span></div>
            <div className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-muted-foreground" /><span>Out: {res.check_out}</span></div>
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Cambiar Estado</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.entries(statusConfig).map(([key, cfg]) => {
            const Icon = cfg.icon;
            const isActive = room.status === key;
            return (
              <Button key={key} variant={isActive ? 'default' : 'outline'} size="sm"
                className={`gap-1.5 rounded-xl text-xs h-10 ${isActive ? cfg.color + ' text-white border-0' : ''}`}
                onClick={() => onStatusChange(key)} disabled={isActive}
                data-testid={`status-btn-${key}`}>
                <Icon className="h-3.5 w-3.5" /> {cfg.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ===== TAB: CONSUMOS =====
function TabConsumos({ room }) {
  const [consumptions, setConsumptions] = useState([]);
  const [total, setTotal] = useState(0);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/rooms/${room.id}/consumptions`),
      api.get('/products?active_only=true'),
    ]).then(([cr, pr]) => {
      setConsumptions(cr.data.items); setTotal(cr.data.total);
      setProducts(pr.data); setLoading(false);
    }).catch(() => setLoading(false));
  }, [room.id]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleAdd = async () => {
    if (!selectedProduct) { toast.error('Seleccione un producto'); return; }
    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;
    try {
      await api.post(`/rooms/${room.id}/consumptions`, {
        product_id: product.id, product_name: product.name,
        quantity: qty, unit_price: product.price,
      });
      toast.success(`${product.name} agregado`);
      setSelectedProduct(''); setQty(1); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    try { await api.delete(`/rooms/${room.id}/consumptions/${id}`); toast.success('Eliminado'); fetch(); }
    catch { toast.error('Error'); }
  };

  const grouped = products.reduce((acc, p) => {
    if (!acc[p.category]) acc[p.category] = [];
    acc[p.category].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-consumos">
      {/* Add consumption */}
      <div className="rounded-xl border p-4 space-y-3">
        <p className="font-semibold text-sm flex items-center gap-2"><Plus className="h-4 w-4" /> Agregar Consumo</p>
        <Select value={selectedProduct} onValueChange={setSelectedProduct}>
          <SelectTrigger data-testid="product-select"><SelectValue placeholder="Seleccionar producto..." /></SelectTrigger>
          <SelectContent>
            {Object.entries(grouped).map(([cat, prods]) => (
              <div key={cat}>
                <p className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase">{cat}</p>
                {prods.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name} — {formatCOP(p.price)}</SelectItem>
                ))}
              </div>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          <div className="w-24">
            <Label className="text-xs">Cant.</Label>
            <Input type="number" min="1" value={qty} onChange={(e) => setQty(parseInt(e.target.value) || 1)} data-testid="consumption-qty" />
          </div>
          <div className="flex-1 flex items-end">
            <Button onClick={handleAdd} className="w-full rounded-xl" data-testid="add-consumption-btn">
              <ShoppingCart className="h-4 w-4 mr-2" /> Agregar
            </Button>
          </div>
        </div>
      </div>

      {/* Consumptions list */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold text-sm">Consumos Registrados</p>
          <Badge variant="outline" className="text-primary font-bold">{formatCOP(total)}</Badge>
        </div>
        {loading ? (
          <div className="flex justify-center py-6"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
        ) : consumptions.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-6">Sin consumos registrados</p>
        ) : (
          <div className="space-y-2">
            {consumptions.map(c => {
              const CatIcon = catIcons[c.category] || Package;
              return (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 group" data-testid={`consumption-${c.id}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <CatIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.product_name}</p>
                      <p className="text-xs text-muted-foreground">{c.quantity} x {formatCOP(c.unit_price)} · {new Date(c.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{formatCOP(c.total)}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive"
                      onClick={() => handleDelete(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== TAB: HOUSEKEEPING =====
function TabHousekeeping({ room }) {
  const [hk, setHk] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(() => {
    api.get(`/rooms/${room.id}/housekeeping`).then(r => { setHk(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [room.id]);

  useEffect(() => { fetch(); }, [fetch]);

  const changeStatus = async (status) => {
    try {
      await api.patch(`/rooms/${room.id}/housekeeping`, { status });
      toast.success(`Estado actualizado a: ${hkStatusConfig[status]?.label}`);
      fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>;

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-housekeeping">
      <div className="rounded-xl border p-4">
        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Estado Actual</p>
        <Badge className={`${hkStatusConfig[hk?.status]?.color || ''} border-0 text-base px-4 py-2`}>
          {hkStatusConfig[hk?.status]?.label || hk?.status}
        </Badge>
        {hk?.updated_by && <p className="text-xs text-muted-foreground mt-2">Última actualización por: {hk.updated_by}</p>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {Object.entries(hkStatusConfig).map(([key, cfg]) => (
          <Button key={key} variant={hk?.status === key ? 'default' : 'outline'}
            className={`rounded-xl text-xs h-12 ${hk?.status === key ? '' : ''}`}
            onClick={() => changeStatus(key)} disabled={hk?.status === key}
            data-testid={`hk-status-${key}`}>
            {cfg.label}
          </Button>
        ))}
      </div>

      <div>
        <p className="font-semibold text-sm mb-3">Historial de Actividad</p>
        {(!hk?.history || hk.history.length === 0) ? (
          <p className="text-sm text-muted-foreground text-center py-4">Sin historial</p>
        ) : (
          <div className="space-y-2">
            {[...hk.history].reverse().map((h, i) => (
              <div key={i} className="flex items-start gap-3 text-sm p-2 rounded-lg hover:bg-muted/30">
                <div className={`h-2 w-2 rounded-full mt-1.5 ${hkStatusConfig[h.status]?.color?.split(' ')[0] || 'bg-muted'}`} />
                <div>
                  <p><span className="font-medium">{h.changed_by_name}</span> cambió a <Badge variant="outline" className="text-xs ml-1">{hkStatusConfig[h.status]?.label}</Badge></p>
                  <p className="text-xs text-muted-foreground">{new Date(h.changed_at).toLocaleString('es-CO')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== TAB: FACTURA =====
function TabFactura({ room }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const resId = room.current_reservation?.id;
    if (!resId) { setLoading(false); return; }
    api.get(`/invoices/${resId}`).then(r => { setInvoice(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [room]);

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>;
  if (!room.current_reservation) return <p className="text-center text-sm text-muted-foreground py-8">No hay reserva activa para facturar</p>;
  if (!invoice) return <p className="text-center text-sm text-muted-foreground py-8">Error cargando factura</p>;

  const invoiceStatus = { pendiente: 'bg-amber-100 text-amber-700', parcial: 'bg-blue-100 text-blue-700', pagado: 'bg-emerald-100 text-emerald-700' };

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-factura">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-sm">Factura #{invoice.id?.slice(0, 8).toUpperCase()}</p>
        <Badge className={`${invoiceStatus[invoice.status] || ''} border-0`}>{invoice.status?.charAt(0).toUpperCase() + invoice.status?.slice(1)}</Badge>
      </div>

      <div className="space-y-1">
        {invoice.line_items?.map((item, i) => (
          <div key={i} className="flex justify-between text-sm py-1.5 px-2 rounded hover:bg-muted/30">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground text-xs">{item.quantity}x</span>
              <span className="truncate">{item.description}</span>
            </div>
            <span className="font-medium shrink-0 ml-2">{formatCOP(item.total)}</span>
          </div>
        ))}
      </div>

      <Separator />
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">Alojamiento</span><span>{formatCOP(invoice.room_subtotal)}</span></div>
        {(invoice.consumptions_subtotal || 0) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Consumos</span><span>{formatCOP(invoice.consumptions_subtotal)}</span></div>}
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCOP(invoice.subtotal)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">IVA ({invoice.tax_rate}%)</span><span>{formatCOP(invoice.tax_amount)}</span></div>
        {invoice.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Descuento</span><span>-{formatCOP(invoice.discount)}</span></div>}
        <Separator />
        <div className="flex justify-between font-bold text-lg"><span>Total</span><span className="text-primary">{formatCOP(invoice.total)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Pagado</span><span className="text-emerald-600 font-semibold">{formatCOP(invoice.paid)}</span></div>
        <div className="flex justify-between font-bold"><span>Saldo</span><span className={invoice.balance > 0 ? 'text-destructive' : 'text-emerald-600'}>{formatCOP(invoice.balance)}</span></div>
      </div>

      <Button className="w-full rounded-xl" onClick={() => navigate(`/facturacion/${room.current_reservation.id}`)} data-testid="go-full-invoice-btn">
        <Receipt className="h-4 w-4 mr-2" /> Ver Factura Completa
      </Button>
    </div>
  );
}

// ===== TAB: PAGO =====
function TabPago({ room }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('efectivo');
  const [amount, setAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [paying, setPaying] = useState(false);

  const fetchInv = useCallback(() => {
    const resId = room.current_reservation?.id;
    if (!resId) { setLoading(false); return; }
    api.get(`/invoices/${resId}`).then(r => { setInvoice(r.data); setAmount(r.data.balance); setLoading(false); })
      .catch(() => setLoading(false));
  }, [room]);

  useEffect(() => { fetchInv(); }, [fetchInv]);

  const handlePay = async () => {
    if (!amount || amount <= 0) { toast.error('Ingrese un monto'); return; }
    setPaying(true);
    try {
      await api.post('/invoices/payments', { invoice_id: invoice.id, method, amount, notes });
      toast.success('Pago registrado');
      setNotes(''); fetchInv();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
    finally { setPaying(false); }
  };

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>;
  if (!room.current_reservation) return <p className="text-center text-sm text-muted-foreground py-8">No hay reserva activa</p>;
  if (!invoice) return <p className="text-center text-sm text-muted-foreground py-8">Sin factura</p>;

  const isPaid = invoice.status === 'pagado';

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-pago">
      {/* Balance */}
      <div className={`rounded-xl p-4 text-center ${isPaid ? 'bg-emerald-50 border border-emerald-200' : 'bg-muted/30'}`}>
        <p className="text-xs text-muted-foreground uppercase mb-1">Saldo Pendiente</p>
        <p className={`text-3xl font-bold ${isPaid ? 'text-emerald-600' : invoice.balance > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
          {formatCOP(invoice.balance)}
        </p>
        <div className="h-2 rounded-full bg-muted overflow-hidden mt-3">
          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${invoice.total > 0 ? Math.min((invoice.paid / invoice.total) * 100, 100) : 0}%` }} />
        </div>
        <p className="text-xs text-muted-foreground mt-1">{formatCOP(invoice.paid)} de {formatCOP(invoice.total)}</p>
      </div>

      {!isPaid && invoice.balance > 0 && (
        <>
          {/* Payment method */}
          <div>
            <Label className="text-xs uppercase tracking-wider">Método de Pago</Label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[{ v: 'efectivo', l: 'Efectivo', i: Banknote }, { v: 'tarjeta', l: 'Tarjeta', i: CreditCard }, { v: 'transferencia', l: 'Transfer.', i: Wallet }].map(m => (
                <Button key={m.v} variant={method === m.v ? 'default' : 'outline'} className="rounded-xl h-12 flex-col gap-0.5 text-xs"
                  onClick={() => setMethod(m.v)} data-testid={`pay-method-${m.v}`}>
                  <m.i className="h-4 w-4" />{m.l}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {[{ v: 'nequi', l: 'Nequi' }, { v: 'daviplata', l: 'Daviplata' }].map(m => (
                <Button key={m.v} variant={method === m.v ? 'default' : 'outline'} className="rounded-xl"
                  onClick={() => setMethod(m.v)}>{m.l}</Button>
              ))}
            </div>
          </div>

          {/* Quick amounts */}
          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" className="rounded-xl text-xs" onClick={() => setAmount(invoice.balance)} data-testid="pay-full-btn">Total</Button>
            <Button variant="outline" className="rounded-xl text-xs" onClick={() => setAmount(Math.round(invoice.balance * 0.5))}>50%</Button>
            <Button variant="outline" className="rounded-xl text-xs" onClick={() => setAmount(Math.round(invoice.balance * 0.25))}>25%</Button>
          </div>

          <div>
            <Label>Monto (COP)</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="text-center text-xl font-bold h-14" data-testid="pay-amount-input" />
          </div>

          <Button className="w-full rounded-xl h-12 text-base" onClick={handlePay} disabled={paying} data-testid="confirm-pay-btn">
            <DollarSign className="h-5 w-5 mr-2" /> {paying ? 'Procesando...' : `Pagar ${formatCOP(amount)}`}
          </Button>
        </>
      )}

      {isPaid && (
        <div className="text-center py-4">
          <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
            <CheckCircle className="h-8 w-8 text-emerald-600" />
          </div>
          <p className="font-heading text-xl font-bold text-emerald-600">Pagado Completo</p>
        </div>
      )}

      {/* Payment history */}
      {invoice.payments?.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Historial</p>
          <div className="space-y-2">
            {invoice.payments.map(p => (
              <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-sm" data-testid={`payment-row-${p.id}`}>
                <div>
                  <p className="font-medium capitalize">{p.method}</p>
                  <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <span className="font-bold text-emerald-600">{formatCOP(p.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ===== MAIN DRAWER =====
export function RoomDrawer({ room, open, onClose, onRoomUpdate }) {
  if (!room) return null;

  const sc = statusConfig[room.status] || statusConfig.disponible;

  const handleStatusChange = async (newStatus) => {
    try {
      await api.put(`/rooms/${room.id}/status`, { status: newStatus });
      toast.success(`Estado cambiado a ${statusConfig[newStatus]?.label}`);
      onRoomUpdate?.();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:w-[540px] lg:w-[580px] p-0 overflow-hidden" data-testid="room-drawer">
        {/* Header */}
        <div className={`${sc.color} text-white p-5`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <span className="text-2xl font-bold">{room.number}</span>
              </div>
              <div>
                <h2 className="font-heading text-xl font-bold">Habitación {room.number}</h2>
                <p className="text-sm opacity-90">{room.room_type?.name || 'Sin tipo'} · Piso {room.floor}</p>
              </div>
            </div>
          </div>
          {room.current_guest && (
            <div className="mt-3 flex items-center gap-2 bg-white/15 rounded-lg p-2 text-sm">
              <User className="h-4 w-4" />
              <span className="font-medium">{room.current_guest}</span>
            </div>
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="resumen" className="flex-1">
          <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0 overflow-x-auto">
            {[
              { value: 'resumen', label: 'Resumen', icon: BedDouble },
              { value: 'consumos', label: 'Consumos', icon: ShoppingCart },
              { value: 'servicio', label: 'Servicio', icon: ClipboardList },
              { value: 'factura', label: 'Factura', icon: Receipt },
              { value: 'pago', label: 'Pago', icon: CreditCard },
            ].map(tab => (
              <TabsTrigger key={tab.value} value={tab.value}
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent gap-1.5 px-4 py-3 text-xs"
                data-testid={`drawer-tab-${tab.value}`}>
                <tab.icon className="h-3.5 w-3.5" /> {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="p-5">
              <TabsContent value="resumen" className="mt-0"><TabResumen room={room} onStatusChange={handleStatusChange} /></TabsContent>
              <TabsContent value="consumos" className="mt-0"><TabConsumos room={room} /></TabsContent>
              <TabsContent value="servicio" className="mt-0"><TabHousekeeping room={room} /></TabsContent>
              <TabsContent value="factura" className="mt-0"><TabFactura room={room} /></TabsContent>
              <TabsContent value="pago" className="mt-0"><TabPago room={room} /></TabsContent>
            </div>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
