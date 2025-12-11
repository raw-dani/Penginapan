<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-6">Dashboard</h1>
      </v-col>
    </v-row>

    <!-- KPI Cards -->
    <v-row>
      <v-col cols="12" sm="6" md="3">
        <v-card class="pa-4" color="primary" dark>
          <v-card-title class="text-h6">
            <v-icon class="me-2">mdi-bed</v-icon>
            Total Rooms
          </v-card-title>
          <v-card-text class="text-h4">
            {{ dashboardStats.total_rooms || 0 }}
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="pa-4" color="success" dark>
          <v-card-title class="text-h6">
            <v-icon class="me-2">mdi-account-group</v-icon>
            Occupied Rooms
          </v-card-title>
          <v-card-text class="text-h4">
            {{ dashboardStats.occupied_rooms || 0 }}
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="pa-4" color="info" dark>
          <v-card-title class="text-h6">
            <v-icon class="me-2">mdi-percent</v-icon>
            Occupancy Rate
          </v-card-title>
          <v-card-text class="text-h4">
            {{ dashboardStats.occupancy_rate ? dashboardStats.occupancy_rate.toFixed(1) : 0 }}%
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" sm="6" md="3">
        <v-card class="pa-4" color="warning" dark>
          <v-card-title class="text-h6">
            <v-icon class="me-2">mdi-cash</v-icon>
            Monthly Revenue
          </v-card-title>
          <v-card-text class="text-h4">
            Rp {{ formatCurrency(dashboardStats.monthly_revenue || 0) }}
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-6">
      <v-col cols="12" md="8">
        <v-card>
          <v-card-title>Recent Reservations</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="reservationHeaders"
              :items="dashboardStats.recent_reservations || []"
              :loading="loading"
              hide-default-footer
              :items-per-page="5"
              density="compact"
            >
              <template v-slot:item.status="{ item }">
                <v-chip
                  :color="getStatusColor(item.status)"
                  size="small"
                  variant="flat"
                >
                  {{ item.status }}
                </v-chip>
              </template>

              <template v-slot:item.total_amount="{ item }">
                Rp {{ formatCurrency(item.total_amount) }}
              </template>

              <template v-slot:item.check_in_date="{ item }">
                {{ formatDate(item.check_in_date) }}
              </template>

              <template v-slot:item.check_out_date="{ item }">
                {{ formatDate(item.check_out_date) }}
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card>
          <v-card-title>Quick Actions</v-card-title>
          <v-card-text>
            <v-btn
              block
              color="primary"
              class="mb-2"
              prepend-icon="mdi-plus"
              to="/reservations/create"
            >
              New Reservation
            </v-btn>

            <v-btn
              block
              color="success"
              class="mb-2"
              prepend-icon="mdi-bed"
              to="/rooms"
            >
              Manage Rooms
            </v-btn>

            <v-btn
              block
              color="info"
              class="mb-2"
              prepend-icon="mdi-chart-line"
              to="/reports"
            >
              View Reports
            </v-btn>

            <v-btn
              block
              color="warning"
              prepend-icon="mdi-account-multiple"
              to="/users"
            >
              Manage Users
            </v-btn>
          </v-card-text>
        </v-card>

        <!-- Today's Summary -->
        <v-card class="mt-4">
          <v-card-title>Today's Summary</v-card-title>
          <v-card-text>
            <div class="d-flex justify-space-between mb-2">
              <span>Active Reservations:</span>
              <strong>{{ dashboardStats.active_reservations || 0 }}</strong>
            </div>
            <div class="d-flex justify-space-between">
              <span>Check-ins Today:</span>
              <strong class="text-success">0</strong>
            </div>
            <div class="d-flex justify-space-between">
              <span>Check-outs Today:</span>
              <strong class="text-warning">0</strong>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { format } from 'date-fns'
import api from '@/services/api'

const loading = ref(true)
const dashboardStats = ref({})

const reservationHeaders = [
  { title: 'Code', key: 'code', width: '120px' },
  { title: 'Guest', key: 'guest_name', width: '150px' },
  { title: 'Room', key: 'room_number', width: '80px' },
  { title: 'Check-in', key: 'check_in_date', width: '100px' },
  { title: 'Check-out', key: 'check_out_date', width: '100px' },
  { title: 'Status', key: 'status', width: '100px' },
  { title: 'Amount', key: 'total_amount', width: '120px' }
]

const getStatusColor = (status) => {
  const colors = {
    pending: 'warning',
    confirmed: 'info',
    checked_in: 'success',
    checked_out: 'secondary',
    cancelled: 'error'
  }
  return colors[status] || 'grey'
}

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID').format(amount)
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  try {
    return format(new Date(dateString), 'dd/MM/yyyy')
  } catch {
    return dateString
  }
}

const loadDashboardData = async () => {
  try {
    loading.value = true
    const response = await api.get('/reports/dashboard')
    dashboardStats.value = response.data.data
  } catch (error) {
    console.error('Failed to load dashboard data:', error)
    // Set default values
    dashboardStats.value = {
      total_rooms: 0,
      occupied_rooms: 0,
      occupancy_rate: 0,
      monthly_revenue: 0,
      active_reservations: 0,
      recent_reservations: []
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboardData()
})
</script>

<style scoped>
.text-h4 {
  font-weight: 500 !important;
}
</style>