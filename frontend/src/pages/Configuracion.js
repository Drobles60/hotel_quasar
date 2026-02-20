import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Separator } from '../components/ui/separator';
import { Settings, Save } from 'lucide-react';
import { toast } from 'sonner';

export default function Configuracion() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/settings').then(r => { setSettings(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/settings', settings);
      setSettings(data);
      toast.success('Configuración guardada');
    } catch (err) { toast.error(err.response?.data?.detail || 'Error al guardar'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!settings) return null;

  return (
    <div className="space-y-6" data-testid="configuracion-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Configuración</h1>
          <p className="text-muted-foreground">Configuración general del hotel</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="rounded-full" data-testid="save-settings-btn">
          <Save className="h-4 w-4 mr-2" /> {saving ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg flex items-center gap-2"><Settings className="h-5 w-5" /> Datos del Hotel</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nombre del Hotel</Label>
              <Input value={settings.hotel_name} onChange={(e) => setSettings({...settings, hotel_name: e.target.value})} data-testid="hotel-name-input" />
            </div>
            <div>
              <Label>Moneda</Label>
              <Input value={settings.currency} onChange={(e) => setSettings({...settings, currency: e.target.value})} data-testid="currency-input" />
            </div>
            <div>
              <Label>Tasa de Impuesto (%)</Label>
              <Input type="number" step="0.1" value={settings.tax_rate} onChange={(e) => setSettings({...settings, tax_rate: parseFloat(e.target.value) || 0})} data-testid="tax-rate-input" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="font-heading text-lg">Horarios y Políticas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Hora de Check-in</Label>
                <Input type="time" value={settings.check_in_time} onChange={(e) => setSettings({...settings, check_in_time: e.target.value})} data-testid="checkin-time-input" />
              </div>
              <div>
                <Label>Hora de Check-out</Label>
                <Input type="time" value={settings.check_out_time} onChange={(e) => setSettings({...settings, check_out_time: e.target.value})} data-testid="checkout-time-input" />
              </div>
            </div>
            <div>
              <Label>Política de Cancelación</Label>
              <Input value={settings.cancellation_policy} onChange={(e) => setSettings({...settings, cancellation_policy: e.target.value})} data-testid="cancel-policy-input" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
