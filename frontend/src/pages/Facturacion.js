import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Separator } from '../components/ui/separator';
import { ArrowLeft, Receipt, DollarSign, Plus, CreditCard, Banknote } from 'lucide-react';
import { toast } from 'sonner';

const invoiceStatusMap = {
  pendiente: { label: 'Pendiente', style: 'bg-amber-100 text-amber-700' },
  parcial: { label: 'Pago Parcial', style: 'bg-blue-100 text-blue-700' },
  pagado: { label: 'Pagado', style: 'bg-emerald-100 text-emerald-700' },
};

export default function Facturacion() {
  const { reservaId } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payDialog, setPayDialog] = useState(false);
  const [payForm, setPayForm] = useState({ method: 'efectivo', amount: 0, notes: '' });

  const fetchInvoice = () => {
    setLoading(true);
    api.get(`/invoices/${reservaId}`).then(r => { setInvoice(r.data); setLoading(false); })
      .catch((err) => { toast.error(err.response?.data?.detail || 'Error cargando factura'); setLoading(false); });
  };

  useEffect(() => { fetchInvoice(); }, [reservaId]);

  const handlePayment = async () => {
    if (!payForm.amount || payForm.amount <= 0) { toast.error('Ingrese un monto válido'); return; }
    try {
      await api.post('/invoices/payments', { invoice_id: invoice.id, ...payForm });
      toast.success('Pago registrado');
      setPayDialog(false);
      setPayForm({ method: 'efectivo', amount: 0, notes: '' });
      fetchInvoice();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!invoice) return <p className="text-center py-10 text-muted-foreground">Factura no encontrada</p>;

  const res = invoice.reservation || {};

  return (
    <div className="space-y-6" data-testid="facturacion-page">
      <div className="flex items-center gap-4">
        <Link to="/reservas"><Button variant="ghost" size="icon" className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button></Link>
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Facturación</h1>
          <p className="text-muted-foreground">Reserva de {res.guest_name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-heading text-xl flex items-center gap-2"><Receipt className="h-5 w-5" /> Factura</CardTitle>
              <Badge className={`${invoiceStatusMap[invoice.status]?.style || ''} border-0`}>{invoiceStatusMap[invoice.status]?.label || invoice.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-muted-foreground">Huésped</span><p className="font-semibold">{res.guest_name}</p></div>
              <div><span className="text-muted-foreground">Email</span><p className="font-semibold">{res.guest_email || '—'}</p></div>
              <div><span className="text-muted-foreground">Check-in</span><p className="font-semibold">{res.check_in}</p></div>
              <div><span className="text-muted-foreground">Check-out</span><p className="font-semibold">{res.check_out}</p></div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{formatCOP(invoice.subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span>IVA ({invoice.tax_rate}%)</span><span>{formatCOP(invoice.tax_amount)}</span></div>
              {invoice.discount > 0 && <div className="flex justify-between text-sm text-emerald-600"><span>Descuento</span><span>-{formatCOP(invoice.discount)}</span></div>}
              <Separator />
              <div className="flex justify-between text-lg font-bold"><span>Total</span><span className="text-primary">{formatCOP(invoice.total)}</span></div>
              <div className="flex justify-between text-sm"><span>Pagado</span><span className="text-emerald-600 font-semibold">{formatCOP(invoice.paid)}</span></div>
              <div className="flex justify-between text-sm"><span>Saldo pendiente</span><span className={`font-bold ${invoice.balance > 0 ? 'text-destructive' : 'text-emerald-600'}`}>{formatCOP(invoice.balance)}</span></div>
            </div>

            {invoice.balance > 0 && (
              <Button onClick={() => { setPayForm({ method: 'efectivo', amount: invoice.balance, notes: '' }); setPayDialog(true); }}
                className="w-full rounded-full" data-testid="register-payment-btn">
                <Plus className="h-4 w-4 mr-2" /> Registrar Pago
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Payments history */}
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg flex items-center gap-2"><DollarSign className="h-5 w-5" /> Pagos</CardTitle></CardHeader>
          <CardContent>
            {invoice.payments?.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-4">Sin pagos registrados</p>
            ) : (
              <div className="space-y-3">
                {invoice.payments?.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg" data-testid={`payment-${p.id}`}>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                        {p.method === 'efectivo' ? <Banknote className="h-4 w-4 text-emerald-600" /> : <CreditCard className="h-4 w-4 text-blue-600" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium capitalize">{p.method}</p>
                        <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString('es-CO')}</p>
                      </div>
                    </div>
                    <span className="font-bold text-sm">{formatCOP(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Dialog */}
      <Dialog open={payDialog} onOpenChange={setPayDialog}>
        <DialogContent data-testid="payment-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Registrar Pago</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Método de Pago</Label>
              <Select value={payForm.method} onValueChange={(v) => setPayForm({...payForm, method: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="efectivo">Efectivo</SelectItem>
                  <SelectItem value="tarjeta">Tarjeta</SelectItem>
                  <SelectItem value="transferencia">Transferencia</SelectItem>
                  <SelectItem value="nequi">Nequi</SelectItem>
                  <SelectItem value="daviplata">Daviplata</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Monto (COP)</Label><Input type="number" value={payForm.amount} onChange={(e) => setPayForm({...payForm, amount: parseFloat(e.target.value) || 0})} data-testid="payment-amount-input" /></div>
            <div><Label>Notas</Label><Input value={payForm.notes} onChange={(e) => setPayForm({...payForm, notes: e.target.value})} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={handlePayment} className="rounded-full" data-testid="confirm-payment-btn">Registrar Pago</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
