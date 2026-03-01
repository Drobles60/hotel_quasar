import { defineBoot } from '#q-app/wrappers'
import axios from 'axios'

// Be careful when using SSR for cross-request state pollution
// due to creating a Singleton instance here;
// If any client changes this (global) instance, it might be a
// good idea to move this instance creation inside of the
// "export default () => {}" function below (which runs individually
// for each client)
const api = axios.create({ baseURL: '/api' })

// --- MOCK STORAGE ---
const mockState = {
  roomTypes: [
    { id: 'std', name: 'Estándar', base_price: 100, capacity: 2, amenities: [] },
    { id: 'dlx', name: 'Deluxe', base_price: 150, capacity: 3, amenities: [] },
    { id: 'suite', name: 'Suite', base_price: 250, capacity: 4, amenities: [] }
  ],
  rooms: [
    { id: 'ix9nx3klj', number: '404', floor: 4, room_type_id: 'std', status: 'disponible', capacity: 4, room_type: { name: 'Estándar' } },
    { id: 'r1', number: '101', floor: 1, room_type_id: 'std', status: 'disponible', capacity: 2, room_type: { name: 'Estándar' } },
    { id: 'r2', number: '102', floor: 1, room_type_id: 'std', status: 'ocupada', capacity: 2, room_type: { name: 'Estándar' }, current_guest: 'Juan Perez' },
    { id: 'r3', number: '201', floor: 2, room_type_id: 'dlx', status: 'disponible', capacity: 3, room_type: { name: 'Deluxe' } },
  ],
  products: [
    { id: 'p1', name: 'Agua Mineral', price: 2000, category: 'Bebidas' },
    { id: 'p2', name: 'Cerveza', price: 5000, category: 'Bebidas' },
    { id: 'p3', name: 'Snack Mix', price: 3000, category: 'Comida' }
  ],
  amenities: [
    { id: 'a1', name: 'WiFi', category: 'General' },
    { id: 'a2', name: 'Aire Acondicionado', category: 'General' },
    { id: 'a3', name: 'Minibar', category: 'General' }
  ],
  rates: [
    { id: 'rt1', room_type_id: 'std', room_type_name: 'Estándar', base_price: 100000, weekend_price: 120000 },
    { id: 'rt2', room_type_id: 'dlx', room_type_name: 'Deluxe', base_price: 150000, weekend_price: 180000 }
  ],
  seasons: [
    { id: 's1', name: 'Temporada Alta Diciembre', start_date: '2024-12-01', end_date: '2025-01-15', multiplier: 1.5, fixed_price: 0, is_active: true }
  ],
  reservations: [
    { id: 'res1', guest_name: 'Juan Perez', guest_email: 'juan@example.com', room_number: '102', room_type_name: 'Estándar', check_in: '2024-03-01', check_out: '2024-03-05', total_price: 450000, status: 'en_curso' }
  ],
  consumptions: {} // room_id -> array
}

export default defineBoot(({ app }) => {
  // Request interceptor
  api.interceptors.request.use((config) => {
    // Helper to generate IDs
    const genId = () => Math.random().toString(36).substr(2, 9);

    // MOCK AUTHENTICATION to bypass backend completely
    if (config.url && config.url.includes('/auth/login')) {
      try {
        const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        if (data && data.email === 'admin@casaalma.com' && data.password === 'admin123') {
          const mockUser = { id: 'admin-mock', email: 'admin@casaalma.com', name: 'Admin Casa Alma', role: 'admin' };
          return Promise.reject({ isMockAuth: true, mockData: { user: mockUser, token: 'mock-token-123' } });
        } else {
          return Promise.reject({ isMockAuthError: true, message: 'Credenciales inválidas (Mock)' });
        }
      } catch { /* ignore */ }
    }

    // MOCK DASHBOARD
    if (config.url && config.url.includes('/dashboard/stats')) {
      return Promise.reject({
        isMockData: true, mockData: {
          total_rooms: mockState.rooms.length + 10,
          available: mockState.rooms.filter(r => r.status === 'disponible').length + 5,
          occupied: mockState.rooms.filter(r => r.status === 'ocupada').length + 3,
          reserved: 2,
          maintenance: 0,
          occupancy_rate: 45,
          today_checkins: 4,
          today_checkouts: 2,
          monthly_revenue: 15400000,
          recent_reservations: mockState.reservations
        }
      });
    }

    // MOCK ROOM TYPES
    if (config.url && config.url.includes('/room-types')) {
      if (config.method === 'get') return Promise.reject({ isMockData: true, mockData: mockState.roomTypes });
      if (config.method === 'post') {
        const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        const newItem = { ...data, id: genId(), amenities: [] };
        mockState.roomTypes.push(newItem);
        return Promise.reject({ isMockData: true, mockData: newItem });
      }
    }

    // MOCK AMENITIES
    if (config.url && config.url.includes('/amenities')) {
      if (config.method === 'get') return Promise.reject({ isMockData: true, mockData: mockState.amenities });
    }

    // MOCK PRODUCTS
    if (config.url && config.url.includes('/products')) {
      if (config.method === 'get') return Promise.reject({ isMockData: true, mockData: mockState.products });
    }

    // MOCK RATES
    if (config.url && config.url.includes('/rates')) {
      if (config.method === 'get') return Promise.reject({ isMockData: true, mockData: mockState.rates });
    }

    // MOCK SEASONS
    if (config.url && config.url.includes('/seasons')) {
      if (config.method === 'get') return Promise.reject({ isMockData: true, mockData: mockState.seasons });
    }

    // MOCK SETTINGS
    if (config.url && config.url.includes('/settings')) {
      if (config.method === 'get') {
        return Promise.reject({
          isMockData: true, mockData: {
            hotel_name: 'Casa Alma',
            theme_color: '#db6e37',
            currency: 'COP',
            tax_rate: 19.0,
            check_in_time: '15:00',
            check_out_time: '11:00',
            cancellation_policy: 'Cancelación gratuita hasta 24h antes del check-in.'
          }
        });
      }
      if (config.method === 'put') {
        const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        return Promise.reject({ isMockData: true, mockData: data });
      }
    }

    // MOCK BILLING & INVOICES
    if (config.url && config.url.includes('/invoices')) {
      const invId = genId();
      if (config.method === 'get') {
        if (config.url.includes('/pdf')) {
          return Promise.reject({ isMockData: true, mockData: new Blob(['Mock PDF Content'], { type: 'application/pdf' }) });
        }
        return Promise.reject({
          isMockData: true, mockData: {
            id: invId,
            status: 'parcial',
            reservation: mockState.reservations[0],
            room: mockState.rooms[1],
            line_items: [
              { type: 'room', description: 'Alojamiento 4 noches', quantity: 4, unit_price: 100000, total: 400000 },
              { type: 'service', id: 'sc1', description: 'Cerveza Club Colombia', detail: 'minibar', quantity: 2, unit_price: 5000, total: 10000 }
            ],
            room_subtotal: 400000,
            services_subtotal: 10000,
            subtotal: 410000,
            tax_rate: 19,
            tax_amount: 77900,
            discount: 0,
            total: 487900,
            paid: 100000,
            balance: 387900,
            payments: [{ id: 'p1', method: 'efectivo', date: new Date().toISOString(), amount: 100000 }]
          }
        });
      }
      if (config.method === 'post' && config.url.includes('/payments')) {
        return Promise.reject({ isMockData: true, mockData: { message: 'Pago registrado' } });
      }
      if (config.method === 'put') {
        const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        return Promise.reject({ isMockData: true, mockData: { ...data, id: invId } });
      }
    }

    // MOCK SERVICE CHARGES
    if (config.url && config.url.includes('/service-charges')) {
      if (config.method === 'post') return Promise.reject({ isMockData: true, mockData: { id: genId() } });
      if (config.method === 'delete') return Promise.reject({ isMockData: true, mockData: { message: 'Eliminado' } });
    }

    // MOCK RESERVATIONS
    if (config.url && config.url.includes('/reservations')) {
      if (config.method === 'get') return Promise.reject({ isMockData: true, mockData: { items: mockState.reservations, total: mockState.reservations.length } });
      if (config.method === 'post') {
        const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
        const resId = genId();
        const newRes = { ...data, id: resId, status: 'confirmada' };
        if (data.room_id) {
          const room = mockState.rooms.find(r => r.id === data.room_id);
          if (room) {
            room.status = 'ocupada';
            room.current_guest = data.guest_name;
            room.current_reservation = newRes;
          }
        }
        mockState.reservations.unshift(newRes);
        return Promise.reject({ isMockData: true, mockData: newRes });
      }
      if (config.method === 'put' && config.url.includes('/status')) {
        return Promise.reject({ isMockData: true, mockData: { message: 'Reserva actualizada (Mock)' } });
      }
    }

    // MOCK ROOMS
    if (config.url && config.url.includes('/rooms')) {
      // Room status update: /api/rooms/{id}/status
      if (config.url.includes('/status') && config.method === 'put') {
        return Promise.reject({ isMockData: true, mockData: { message: 'OK' } });
      }

      // Consumptions: /api/rooms/{id}/consumptions
      if (config.url.includes('/consumptions')) {
        const roomId = config.url.split('/rooms/')[1].split('/')[0];
        if (config.method === 'get') {
          const items = mockState.consumptions[roomId] || [];
          return Promise.reject({ isMockData: true, mockData: { items, total: items.reduce((a, b) => a + (b.total || 0), 0) } });
        }
        if (config.method === 'post') {
          const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
          const newItem = { ...data, id: genId(), total: data.quantity * data.unit_price, created_at: new Date().toISOString() };
          if (!mockState.consumptions[roomId]) mockState.consumptions[roomId] = [];
          mockState.consumptions[roomId].push(newItem);
          return Promise.reject({ isMockData: true, mockData: newItem });
        }
      }

      if (config.method === 'get') {
        const mockResponse = {
          items: mockState.rooms,
          total: mockState.rooms.length,
          page: 1,
          limit: 50
        };
        return Promise.reject({ isMockData: true, mockData: mockResponse });
      } else if (config.method === 'post') {
        try {
          const data = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
          const newRoom = {
            ...data,
            id: genId(),
            room_type: mockState.roomTypes.find(t => t.id === data.room_type_id) || { name: 'Desconocido' }
          };
          mockState.rooms.unshift(newRoom); // Add to beginning
          return Promise.reject({ isMockData: true, mockData: newRoom });
        } catch {
          // ignore
        }
      }
    }

    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  // Response interceptor
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      // Handle MOCK DATA requests
      if (error && (error.isMockAuth || error.isMockData)) {
        return Promise.resolve({ data: error.mockData });
      }
      if (error && error.isMockAuthError) {
        return Promise.reject({ response: { data: { detail: error.message } } });
      }

      if (error.response?.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
      return Promise.reject(error)
    }
  )

  app.config.globalProperties.$axios = axios
  app.config.globalProperties.$api = api
})

export { api }
