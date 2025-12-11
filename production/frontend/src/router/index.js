import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Auth/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard/Index.vue'),
        meta: { title: 'Dashboard' }
      },
      {
        path: 'rooms',
        name: 'Rooms',
        component: () => import('@/views/Rooms/Index.vue'),
        meta: { title: 'Rooms Management', roles: ['admin', 'manager', 'staff'] }
      },
      {
        path: 'reservations',
        name: 'Reservations',
        component: () => import('@/views/Reservations/Index.vue'),
        meta: { title: 'Reservations', roles: ['admin', 'manager', 'staff'] }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/Users/Index.vue'),
        meta: { title: 'User Management', roles: ['admin'] }
      },
      {
        path: 'reports',
        name: 'Reports',
        component: () => import('@/views/Reports/Index.vue'),
        meta: { title: 'Reports & Analytics', roles: ['admin', 'manager'] }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guards
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // Initialize auth state if not done yet
  if (!authStore.user && localStorage.getItem('user')) {
    authStore.initializeAuth()
  }

  const requiresAuth = to.matched.some(record => record.meta.requiresAuth !== false)
  const requiredRoles = to.matched.find(record => record.meta.roles)?.meta.roles

  // Check authentication
  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
    return
  }

  // Check role-based access
  if (requiredRoles && !requiredRoles.includes(authStore.userRole)) {
    // Redirect to dashboard if user doesn't have required role
    next('/')
    return
  }

  // Set page title
  if (to.meta.title) {
    document.title = `${to.meta.title} - Penginapan`
  }

  next()
})

export default router