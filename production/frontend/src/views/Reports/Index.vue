<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-6">Reports & Analytics</h1>
      </v-col>
    </v-row>

    <!-- Report Tabs -->
    <v-tabs v-model="activeTab" class="mb-6">
      <v-tab value="dashboard">Dashboard</v-tab>
      <v-tab value="revenue">Revenue</v-tab>
      <v-tab value="occupancy">Occupancy</v-tab>
      <v-tab value="guests">Guests</v-tab>
      <v-tab value="rooms">Room Performance</v-tab>
    </v-tabs>

    <v-tabs-window v-model="activeTab">
      <!-- Dashboard Tab -->
      <v-tabs-window-item value="dashboard">
        <v-row>
          <v-col cols="12" md="3" v-for="stat in summaryStats" :key="stat.key">
            <v-card class="pa-4" :color="stat.color" dark>
              <v-card-title class="text-h6">
                <v-icon class="me-2">{{ stat.icon }}</v-icon>
                {{ stat.title }}
              </v-card-title>
              <v-card-text class="text-h4">
                {{ stat.value }}
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </v-tabs-window-item>

      <!-- Revenue Tab -->
      <v-tabs-window-item value="revenue">
        <v-card class="mb-6">
          <v-card-title>Revenue Filters</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="revenueFilters.start_date"
                  label="Start Date"
                  type="date"
                  :max="revenueFilters.end_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="revenueFilters.end_date"
                  label="End Date"
                  type="date"
                  :min="revenueFilters.start_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="3">
                <v-select
                  v-model="revenueFilters.group_by"
                  :items="groupByOptions"
                  label="Group By"
                ></v-select>
              </v-col>
              <v-col cols="12" md="3">
                <v-btn color="primary" @click="loadRevenueReport" :loading="loading">
                  Generate Report
                </v-btn>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <v-card v-if="revenueData.length > 0">
          <v-card-title>Revenue Report</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="revenueHeaders"
              :items="revenueData"
              :loading="loading"
              hide-default-footer
            >
              <template v-slot:item.revenue="{ item }">
                Rp {{ formatCurrency(item.revenue) }}
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-tabs-window-item>

      <!-- Occupancy Tab -->
      <v-tabs-window-item value="occupancy">
        <v-card class="mb-6">
          <v-card-title>Occupancy Filters</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="occupancyFilters.start_date"
                  label="Start Date"
                  type="date"
                  :max="occupancyFilters.end_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="occupancyFilters.end_date"
                  label="End Date"
                  type="date"
                  :min="occupancyFilters.start_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-btn color="primary" @click="loadOccupancyReport" :loading="loading">
                  Generate Report
                </v-btn>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <v-card v-if="occupancyData.length > 0">
          <v-card-title>Occupancy Report</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="occupancyHeaders"
              :items="occupancyData"
              :loading="loading"
              hide-default-footer
            >
              <template v-slot:item.occupancy_rate="{ item }">
                {{ item.occupancy_rate.toFixed(1) }}%
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-tabs-window-item>

      <!-- Guests Tab -->
      <v-tabs-window-item value="guests">
        <v-card class="mb-6">
          <v-card-title>Guest Analytics Filters</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="guestFilters.start_date"
                  label="Start Date"
                  type="date"
                  :max="guestFilters.end_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="guestFilters.end_date"
                  label="End Date"
                  type="date"
                  :min="guestFilters.start_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-btn color="primary" @click="loadGuestReport" :loading="loading">
                  Generate Report
                </v-btn>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <v-card v-if="guestData.length > 0">
          <v-card-title>Guest Analytics</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="guestHeaders"
              :items="guestData"
              :loading="loading"
              hide-default-footer
            >
              <template v-slot:item.total_spent="{ item }">
                Rp {{ formatCurrency(item.total_spent) }}
              </template>
              <template v-slot:item.avg_spent_per_stay="{ item }">
                Rp {{ formatCurrency(item.avg_spent_per_stay) }}
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-tabs-window-item>

      <!-- Room Performance Tab -->
      <v-tabs-window-item value="rooms">
        <v-card class="mb-6">
          <v-card-title>Room Performance Filters</v-card-title>
          <v-card-text>
            <v-row>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="roomFilters.start_date"
                  label="Start Date"
                  type="date"
                  :max="roomFilters.end_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="roomFilters.end_date"
                  label="End Date"
                  type="date"
                  :min="roomFilters.start_date"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-btn color="primary" @click="loadRoomReport" :loading="loading">
                  Generate Report
                </v-btn>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <v-card v-if="roomData.length > 0">
          <v-card-title>Room Performance</v-card-title>
          <v-card-text>
            <v-data-table
              :headers="roomHeaders"
              :items="roomData"
              :loading="loading"
              hide-default-footer
            >
              <template v-slot:item.total_revenue="{ item }">
                Rp {{ formatCurrency(item.total_revenue) }}
              </template>
              <template v-slot:item.avg_revenue_per_booking="{ item }">
                Rp {{ formatCurrency(item.avg_revenue_per_booking) }}
              </template>
              <template v-slot:item.utilization_rate="{ item }">
                {{ item.utilization_rate.toFixed(1) }}%
              </template>
            </v-data-table>
          </v-card-text>
        </v-card>
      </v-tabs-window-item>
    </v-tabs-window>
  </v-container>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import api from '@/services/api'

const activeTab = ref('dashboard')
const loading = ref(false)

// Summary stats
const summaryStats = ref([])

// Revenue data
const revenueData = ref([])
const revenueFilters = reactive({
  start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end_date: new Date().toISOString().split('T')[0],
  group_by: 'month'
})

// Occupancy data
const occupancyData = ref([])
const occupancyFilters = reactive({
  start_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end_date: new Date().toISOString().split('T')[0]
})

// Guest data
const guestData = ref([])
const guestFilters = reactive({
  start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end_date: new Date().toISOString().split('T')[0]
})

// Room data
const roomData = ref([])
const roomFilters = reactive({
  start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end_date: new Date().toISOString().split('T')[0]
})

// Options
const groupByOptions = [
  { title: 'Day', value: 'day' },
  { title: 'Week', value: 'week' },
  { title: 'Month', value: 'month' }
]

// Table headers
const revenueHeaders = [
  { title: 'Period', key: 'period' },
  { title: 'Revenue', key: 'revenue' },
  { title: 'Transactions', key: 'transactions' }
]

const occupancyHeaders = [
  { title: 'Date', key: 'date' },
  { title: 'Occupancy Rate', key: 'occupancy_rate' },
  { title: 'Occupied Rooms', key: 'occupied_rooms' },
  { title: 'Available Rooms', key: 'available_rooms' }
]

const guestHeaders = [
  { title: 'Guest Name', key: 'guest_name' },
  { title: 'Email', key: 'email' },
  { title: 'Total Stays', key: 'total_stays' },
  { title: 'Total Spent', key: 'total_spent' },
  { title: 'Avg per Stay', key: 'avg_spent_per_stay' },
  { title: 'Last Visit', key: 'last_visit' }
]

const roomHeaders = [
  { title: 'Room Number', key: 'room_number' },
  { title: 'Room Type', key: 'room_type' },
  { title: 'Total Bookings', key: 'total_bookings' },
  { title: 'Total Revenue', key: 'total_revenue' },
  { title: 'Avg Revenue/Booking', key: 'avg_revenue_per_booking' },
  { title: 'Utilization Rate', key: 'utilization_rate' }
]

// Computed
const formattedSummaryStats = computed(() => [
  {
    key: 'total_users',
    title: 'Total Guests',
    value: summaryStats.value.total_users || 0,
    icon: 'mdi-account-group',
    color: 'primary'
  },
  {
    key: 'total_reservations',
    title: 'Total Reservations',
    value: summaryStats.value.total_reservations || 0,
    icon: 'mdi-calendar-check',
    color: 'success'
  },
  {
    key: 'total_revenue',
    title: 'Total Revenue',
    value: `Rp ${formatCurrency(summaryStats.value.total_revenue || 0)}`,
    icon: 'mdi-cash',
    color: 'warning'
  },
  {
    key: 'pending_payments',
    title: 'Pending Payments',
    value: summaryStats.value.pending_payments || 0,
    icon: 'mdi-clock-outline',
    color: 'error'
  }
])

// Methods
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID').format(amount)
}

const loadSummaryStats = async () => {
  try {
    const response = await api.get('/reports/summary')
    summaryStats.value = response.data.data
  } catch (error) {
    console.error('Failed to load summary stats:', error)
  }
}

const loadRevenueReport = async () => {
  try {
    loading.value = true
    const response = await api.get('/reports/revenue', {
      params: revenueFilters
    })
    revenueData.value = response.data.data
  } catch (error) {
    console.error('Failed to load revenue report:', error)
  } finally {
    loading.value = false
  }
}

const loadOccupancyReport = async () => {
  try {
    loading.value = true
    const response = await api.get('/reports/occupancy', {
      params: occupancyFilters
    })
    occupancyData.value = response.data.data
  } catch (error) {
    console.error('Failed to load occupancy report:', error)
  } finally {
    loading.value = false
  }
}

const loadGuestReport = async () => {
  try {
    loading.value = true
    const response = await api.get('/reports/guests', {
      params: guestFilters
    })
    guestData.value = response.data.data
  } catch (error) {
    console.error('Failed to load guest report:', error)
  } finally {
    loading.value = false
  }
}

const loadRoomReport = async () => {
  try {
    loading.value = true
    const response = await api.get('/reports/rooms/performance', {
      params: roomFilters
    })
    roomData.value = response.data.data
  } catch (error) {
    console.error('Failed to load room report:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSummaryStats()
})
</script>

<style scoped>
.v-card {
  margin-bottom: 1rem;
}
</style>