const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    component: () => import('pages/LoginPage.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: 'dashboard', component: () => import('pages/DashboardPage.vue') },
      { path: 'habitaciones', component: () => import('pages/HabitacionesPage.vue') },
      { path: 'habitaciones/:id', component: () => import('pages/HabitacionDetallePage.vue'), props: true },
      { path: 'tipos-habitacion', component: () => import('pages/TiposHabitacionPage.vue') },
      { path: 'amenities', component: () => import('pages/AmenitiesPage.vue') },
      { path: 'productos', component: () => import('pages/ProductosPage.vue') },
      { path: 'tarifas', component: () => import('pages/TarifasPage.vue') },
      { path: 'temporadas', component: () => import('pages/TemporadasPage.vue') },
      { path: 'overrides-fecha', component: () => import('pages/OverridesFechaPage.vue') },
      { path: 'reservas', component: () => import('pages/ReservasPage.vue') },
      { path: 'facturacion/:reservaId', component: () => import('pages/FacturacionPage.vue'), props: true },
      { path: 'configuracion', component: () => import('pages/ConfiguracionPage.vue') },
    ]
  },

  // Always leave this as last one
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue')
  }
]

export default routes
