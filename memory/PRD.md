# Casa Alma - Hotel Management System PRD

## Problem Statement
Sistema completo de gestión hotelera para un solo hotel en Colombia. Incluye inventario de habitaciones/amenities, catálogo público, reservas con check-in/out, precios configurables (temporadas/overrides/fin de semana), facturación básica, y control de roles (Admin/Recepción).

## Architecture
- **Frontend**: React + TailwindCSS + Shadcn UI + React Router + Axios
- **Backend**: FastAPI (Python) + MongoDB (motor)
- **Auth**: JWT con bcrypt, roles: admin/reception
- **Currency**: COP (Peso Colombiano)
- **Language**: Español (Colombia)

## User Personas
1. **Administrador**: Configura habitaciones, amenities, precios, temporadas, usuarios y ajustes del sistema
2. **Recepcionista**: Gestiona reservas, check-in/out, facturación
3. **Huésped/Cliente**: Navega catálogo público, selecciona fechas, realiza reservas

## Core Requirements (Static)
- RBAC con middleware backend + guards frontend
- CRUD completo para habitaciones, tipos, amenities, tarifas, temporadas, overrides
- Catálogo público con filtros y cálculo de precios dinámico
- Reservas con flujo completo: Pendiente → Confirmada → En curso → Finalizada
- Facturación básica con IVA 19% y registro de pagos
- UI responsive, mobile-first, minimalista

## What's Been Implemented (Feb 2026)

### Backend (17 archivos)
- Auth: JWT login/register con roles
- Room Types: CRUD + plantilla de amenities
- Rooms: CRUD + asignación de amenities + estados
- Amenities: CRUD con categorías
- Rates: Tarifas base + fin de semana por tipo
- Seasons: Temporadas alta/baja con multiplicador/precio fijo
- Date Overrides: Precios por fecha específica
- Catalog: API pública + cálculo de precios dinámico
- Reservations: CRUD + estados + check-in/out + asignación de habitación
- Invoices: Generación automática + registro de pagos + estados (pendiente/parcial/pagado)
- Settings: Configuración general del hotel
- Dashboard: Estadísticas de ocupación, ingresos, reservas recientes
- Seed: Datos iniciales (admin, tipos, habitaciones, amenities, tarifas, temporadas)

### Frontend (13 páginas + layouts)
- /catalogo: Hero + búsqueda + filtros + cards de habitaciones + reserva
- /login: Formulario con fondo hotelero
- /dashboard: Stats cards + reservas recientes + estado de habitaciones
- /habitaciones: Tabla con filtros + CRUD + estados
- /habitaciones/:id: Detalle + asignación de amenities con checkboxes
- /tipos-habitacion: CRUD + plantilla de amenities
- /amenities: CRUD con categorías
- /tarifas: Configuración de precios base + fin de semana
- /temporadas: CRUD con multiplicadores
- /overrides-fecha: Precios por fecha específica
- /reservas: Lista + filtros + acciones (confirmar, check-in/out, cancelar)
- /facturacion/:id: Factura detallada + historial de pagos
- /configuracion: Nombre hotel, IVA, horarios, políticas

### Design
- Brand: Casa Alma (Terracotta #C05621 + Sage Green #4F772D)
- Fonts: Playfair Display (headings) + DM Sans (body)
- Theme: Warm off-white background (#FDFCF6)
- Responsive sidebar admin layout

## Testing Results
- Backend: 100% (all tests passed)
- Frontend: 100%
- Integration: 100%

### Iteration 2 (Feb 2026) - UX Improvements
- Check-in wizard flow (3 steps: Guest data → Room → Confirm)
- POS-style invoicing with itemized charges
- Service charges system (minibar, restaurant, laundry, room service)
- Quick payment buttons (Total, 50%, 25%, custom)
- Discount support (5%, 10%, 15% or custom amount)
- PDF export for invoices
- Split payment across multiple methods (efectivo, tarjeta, transferencia, Nequi, Daviplata)

## Prioritized Backlog

### P0 (Critical)
- ✅ All implemented

### P1 (Important - Next Phase)
- Vista calendario de ocupación (semanal/mensual en backoffice)
- Registro/gestión de usuarios (CRUD de usuarios por admin)
- Paginación completa en todas las listas
- Búsqueda avanzada en reservas

### P2 (Nice to Have)
- Exportar facturas a PDF
- Estadísticas avanzadas con gráficos (Recharts)
- Notificaciones por email de reservas
- Reportes de ocupación e ingresos
- Multi-idioma (inglés)
- Modo oscuro
- Upload de imágenes de habitaciones

## Credentials
- Admin: admin@casaalma.com / admin123
- Recepción: recepcion@casaalma.com / recepcion123
