import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Slider } from '../components/ui/slider';
import { Hotel, CalendarIcon, Users, Search, Wifi, Bath, Tv, Coffee, Wind, Lock, Waves, BedDouble, Fence, Wine, Star, Filter, X, MapPin, Phone, Mail } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from 'sonner';

const iconMap = { wifi: Wifi, bath: Bath, tv: Tv, coffee: Coffee, 'thermometer-snowflake': Wind, lock: Lock, waves: Waves, 'bed-double': BedDouble, fence: Fence, wine: Wine, star: Star };

export default function Catalogo() {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [capacity, setCapacity] = useState('');
  const [priceRange, setPriceRange] = useState([0, 600000]);
  const [showFilters, setShowFilters] = useState(false);
  const [bookDialog, setBookDialog] = useState(null);
  const [bookForm, setBookForm] = useState({ guest_name: '', guest_email: '', guest_phone: '', guest_document_type: 'CC', guest_document_number: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchCatalog = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (capacity) params.set('capacity', capacity);
    if (priceRange[0] > 0) params.set('min_price', priceRange[0]);
    if (priceRange[1] < 600000) params.set('max_price', priceRange[1]);
    if (checkIn) params.set('check_in', format(checkIn, 'yyyy-MM-dd'));
    if (checkOut) params.set('check_out', format(checkOut, 'yyyy-MM-dd'));
    api.get(`/catalog?${params.toString()}`).then(r => { setTypes(r.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchCatalog(); }, []);

  const handleSearch = () => fetchCatalog();

  const handleBook = async () => {
    if (!bookForm.guest_name) { toast.error('Ingrese su nombre'); return; }
    if (!checkIn || !checkOut) { toast.error('Seleccione fechas de estadía'); return; }
    setSubmitting(true);
    try {
      await api.post('/reservations', {
        ...bookForm, room_type_id: bookDialog.id,
        check_in: format(checkIn, 'yyyy-MM-dd'), check_out: format(checkOut, 'yyyy-MM-dd'),
        total_price: bookDialog.pricing?.total || 0,
      });
      toast.success('Reserva creada exitosamente. Nos pondremos en contacto pronto.');
      setBookDialog(null);
      setBookForm({ guest_name: '', guest_email: '', guest_phone: '', guest_document_type: 'CC', guest_document_number: '' });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al crear reserva');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="relative h-[50vh] min-h-[400px] overflow-hidden" data-testid="catalog-hero">
        <img src="https://images.unsplash.com/photo-1683636799861-4372af89d47b?crop=entropy&cs=srgb&fm=jpg&q=85"
          alt="Casa Alma" className="w-full h-full object-cover" />
        <div className="absolute inset-0 hero-gradient" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-4">
          <Hotel className="h-12 w-12 mb-4 opacity-90" strokeWidth={1} />
          <h1 className="font-heading text-5xl md:text-7xl font-bold tracking-tight mb-3">Casa Alma</h1>
          <p className="text-lg md:text-xl opacity-90 max-w-xl font-body">El Alma de la Hospitalidad Colombiana</p>
        </div>
        <div className="absolute top-4 right-4">
          <Link to="/login">
            <Button variant="outline" className="bg-white/10 backdrop-blur-sm border-white/20 text-white hover:bg-white/20 rounded-full" data-testid="admin-login-btn">
              Acceso Admin
            </Button>
          </Link>
        </div>
      </div>

      {/* Search Bar */}
      <div className="max-w-5xl mx-auto -mt-10 relative z-10 px-4">
        <Card className="shadow-xl border-0" data-testid="search-bar">
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col md:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <Label className="text-xs mb-1 block">Llegada</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start font-normal" data-testid="checkin-picker">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {checkIn ? format(checkIn, 'dd MMM yyyy', { locale: es }) : 'Seleccionar'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={checkIn} onSelect={setCheckIn} locale={es} disabled={(d) => d < new Date()} /></PopoverContent>
                </Popover>
              </div>
              <div className="flex-1 w-full">
                <Label className="text-xs mb-1 block">Salida</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start font-normal" data-testid="checkout-picker">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {checkOut ? format(checkOut, 'dd MMM yyyy', { locale: es }) : 'Seleccionar'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={checkOut} onSelect={setCheckOut} locale={es} disabled={(d) => d <= (checkIn || new Date())} /></PopoverContent>
                </Popover>
              </div>
              <div className="w-full md:w-32">
                <Label className="text-xs mb-1 block">Huéspedes</Label>
                <Select value={capacity} onValueChange={setCapacity}>
                  <SelectTrigger data-testid="capacity-select"><SelectValue placeholder="Todos" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="1">1</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3+</SelectItem>
                    <SelectItem value="4">4+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSearch} className="rounded-full px-8 w-full md:w-auto" data-testid="search-btn">
                <Search className="h-4 w-4 mr-2" /> Buscar
              </Button>
              <Button variant="outline" size="icon" className="rounded-full shrink-0" onClick={() => setShowFilters(!showFilters)} data-testid="filters-btn">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
            {showFilters && (
              <div className="mt-4 pt-4 border-t space-y-3 animate-fade-in">
                <div>
                  <Label className="text-xs">Rango de precio por noche</Label>
                  <Slider value={priceRange} onValueChange={setPriceRange} min={0} max={600000} step={10000} className="mt-2" />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>{formatCOP(priceRange[0])}</span><span>{formatCOP(priceRange[1])}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Room Types Grid */}
      <div className="max-w-6xl mx-auto px-4 py-12 md:py-20">
        <h2 className="font-heading text-3xl md:text-4xl font-semibold text-center mb-3">Nuestras Habitaciones</h2>
        <p className="text-center text-muted-foreground mb-12 max-w-lg mx-auto">Descubra el confort y la elegancia en cada rincón de Casa Alma</p>

        {loading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
        ) : types.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No se encontraron habitaciones con los filtros seleccionados</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8" data-testid="room-types-grid">
            {types.map((rt) => {
              const AmenityIcon = (name) => iconMap[name] || Star;
              return (
                <Card key={rt.id} className="overflow-hidden border-0 shadow-lg card-hover" data-testid={`room-type-card-${rt.id}`}>
                  <div className="relative h-64 overflow-hidden">
                    <img src={rt.image_url || 'https://images.pexels.com/photos/32418082/pexels-photo-32418082.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'}
                      alt={rt.name} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                    <div className="absolute top-4 left-4">
                      <Badge className="bg-white/90 text-foreground backdrop-blur-sm">{rt.available_rooms} disponibles</Badge>
                    </div>
                  </div>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-heading text-2xl font-semibold">{rt.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> Hasta {rt.base_capacity} huéspedes
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-primary">{formatCOP(rt.pricing?.average_per_night || rt.base_price)}</p>
                        <p className="text-xs text-muted-foreground">por noche</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{rt.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {rt.amenities?.slice(0, 6).map((am) => {
                        const Icon = AmenityIcon(am.icon);
                        return (
                          <Badge key={am.id} variant="outline" className="gap-1.5 py-1 px-2.5 text-xs">
                            <Icon className="h-3 w-3" strokeWidth={1.5} /> {am.name}
                          </Badge>
                        );
                      })}
                      {rt.amenities?.length > 6 && <Badge variant="outline" className="text-xs">+{rt.amenities.length - 6} más</Badge>}
                    </div>
                    {rt.pricing && (
                      <div className="bg-muted/50 rounded-lg p-3">
                        <div className="flex justify-between text-sm">
                          <span>{rt.pricing.nights} noches</span>
                          <span className="font-bold text-lg">{formatCOP(rt.pricing.total)}</span>
                        </div>
                      </div>
                    )}
                    <Button className="w-full rounded-full" onClick={() => setBookDialog(rt)} data-testid={`book-btn-${rt.id}`}>
                      Reservar
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-foreground text-background py-12 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-heading text-2xl font-bold mb-3">Casa Alma</h3>
            <p className="text-sm opacity-70">El Alma de la Hospitalidad Colombiana. Un santuario boutique que combina el lujo moderno con la calidez colombiana.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Contacto</h4>
            <div className="space-y-2 text-sm opacity-70">
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Cartagena, Colombia</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> +57 (605) 123-4567</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> info@casaalma.com</p>
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Enlaces</h4>
            <div className="space-y-2 text-sm opacity-70">
              <Link to="/catalogo" className="block hover:opacity-100">Catálogo</Link>
              <Link to="/login" className="block hover:opacity-100">Acceso Administrativo</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Book Dialog */}
      <Dialog open={!!bookDialog} onOpenChange={(o) => !o && setBookDialog(null)}>
        <DialogContent className="max-w-md" data-testid="book-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Reservar {bookDialog?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {(!checkIn || !checkOut) && (
              <p className="text-sm text-destructive">Seleccione fechas de llegada y salida antes de reservar</p>
            )}
            {bookDialog?.pricing && (
              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <p>{bookDialog.pricing.nights} noches: <strong>{formatCOP(bookDialog.pricing.total)}</strong></p>
              </div>
            )}
            <div className="space-y-3">
              <div><Label>Nombre completo *</Label><Input value={bookForm.guest_name} onChange={(e) => setBookForm({...bookForm, guest_name: e.target.value})} data-testid="book-guest-name" /></div>
              <div><Label>Email</Label><Input type="email" value={bookForm.guest_email} onChange={(e) => setBookForm({...bookForm, guest_email: e.target.value})} data-testid="book-guest-email" /></div>
              <div><Label>Teléfono</Label><Input value={bookForm.guest_phone} onChange={(e) => setBookForm({...bookForm, guest_phone: e.target.value})} data-testid="book-guest-phone" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tipo Doc.</Label>
                  <Select value={bookForm.guest_document_type} onValueChange={(v) => setBookForm({...bookForm, guest_document_type: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CC">C.C.</SelectItem>
                      <SelectItem value="CE">C.E.</SelectItem>
                      <SelectItem value="PP">Pasaporte</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Número</Label><Input value={bookForm.guest_document_number} onChange={(e) => setBookForm({...bookForm, guest_document_number: e.target.value})} data-testid="book-guest-doc" /></div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleBook} disabled={submitting || !checkIn || !checkOut} className="rounded-full" data-testid="confirm-book-btn">
              {submitting ? 'Procesando...' : 'Confirmar Reserva'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
