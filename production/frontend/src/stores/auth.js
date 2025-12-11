import { defineStore } from 'pinia'
import api from '@/services/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    refreshToken: localStorage.getItem('refresh_token') || null,
    isAuthenticated: !!localStorage.getItem('token'),
    loading: false,
    error: null
  }),

  getters: {
    userRole: (state) => state.user?.role || null,
    isAdmin: (state) => state.user?.role === 'admin',
    isManager: (state) => ['admin', 'manager'].includes(state.user?.role),
    isStaff: (state) => ['admin', 'manager', 'staff'].includes(state.user?.role),
    isGuest: (state) => state.user?.role === 'guest',
    userName: (state) => state.user?.full_name || state.user?.username || 'User'
  },

  actions: {
    async login(credentials) {
      this.loading = true
      this.error = null

      try {
        const response = await api.post('/auth/login', credentials)

        const { token, refresh_token, user } = response.data.data

        // Store in localStorage
        localStorage.setItem('token', token)
        localStorage.setItem('refresh_token', refresh_token)
        localStorage.setItem('user', JSON.stringify(user))

        // Update state
        this.token = token
        this.refreshToken = refresh_token
        this.user = user
        this.isAuthenticated = true

        // Set axios default header
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`

        return { success: true }
      } catch (error) {
        this.error = error.response?.data?.message || 'Login failed'
        return { success: false, error: this.error }
      } finally {
        this.loading = false
      }
    },

    async register(userData) {
      this.loading = true
      this.error = null

      try {
        const response = await api.post('/auth/register', userData)

        return { success: true, message: response.data.message }
      } catch (error) {
        this.error = error.response?.data?.message || 'Registration failed'
        return { success: false, error: this.error }
      } finally {
        this.loading = false
      }
    },

    async logout() {
      try {
        await api.post('/auth/logout')
      } catch (error) {
        console.error('Logout error:', error)
      } finally {
        this.clearAuth()
      }
    },

    async getCurrentUser() {
      try {
        const response = await api.get('/auth/me')
        const user = response.data.data

        // Update stored user data
        localStorage.setItem('user', JSON.stringify(user))
        this.user = user

        return user
      } catch (error) {
        // If token is invalid, clear auth
        if (error.response?.status === 401) {
          this.clearAuth()
        }
        throw error
      }
    },

    async refreshToken() {
      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (!refreshToken) {
          throw new Error('No refresh token available')
        }

        const response = await api.post('/auth/refresh', {
          refresh_token: refreshToken
        })

        const { token } = response.data.data

        // Update token
        localStorage.setItem('token', token)
        this.token = token

        // Set axios default header
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`

        return token
      } catch (error) {
        this.clearAuth()
        throw error
      }
    },

    clearAuth() {
      // Clear localStorage
      localStorage.removeItem('token')
      localStorage.removeItem('refresh_token')
      localStorage.removeItem('user')

      // Clear state
      this.user = null
      this.token = null
      this.refreshToken = null
      this.isAuthenticated = false

      // Clear axios header
      delete api.defaults.headers.common['Authorization']
    },

    initializeAuth() {
      const token = localStorage.getItem('token')
      const user = localStorage.getItem('user')

      if (token && user) {
        this.token = token
        this.user = JSON.parse(user)
        this.isAuthenticated = true

        // Set axios default header
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      }
    }
  }
})