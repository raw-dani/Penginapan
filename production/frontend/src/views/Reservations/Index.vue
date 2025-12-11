<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <div class="d-flex justify-space-between align-center mb-6">
          <h1 class="text-h4">Reservations</h1>
          <v-btn
            color="primary"
            prepend-icon="mdi-plus"
            to="/reservations/create"
          >
            New Reservation
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <!-- Filters -->
    <v-row class="mb-6">
      <v-col cols="12" md="3">
        <v-select
          v-model="filters.status"
          :items="statusOptions"
          label="Status"
          clearable
          @update:model-value="loadReservations"
        ></v-select>
      </v-col>
      <v-col cols="12" md="3">
        <v-text-field
          v-model="filters.reservation_code"
          label="Reservation Code"
          clearable
          @keyup.enter="loadReservations"
        ></v-text-field>
      </v-col>
      <v-col cols="12" md="3">
        <v-text-field
          v-model="filters.guest_name"
          label="Guest Name"
          clearable
          @keyup.enter="loadReservations"
        ></v-text-field>
      </v-col>
      <v-col cols="12" md="3">
        <v-btn color="primary" @click="loadReservations">
          <v-icon>mdi-magnify</v-icon>
          Search
        </v-btn>
      </v-col>
    </v-row>

    <!-- Reservations Table -->
    <v-card>
      <v-data-table
        :headers="headers"
        :items="reservations"
        :loading="loading"
        :items-per-page="10"
        class="elevation-1"
      >
        <template v-slot:item.reservation_code="{ item }">
          <v-chip
            color="primary"
            variant="outlined"
            size="small"
          >
            {{ item.reservation_code }}
          </v-chip>
        </template>

        <template v-slot:item.guest_name="{ item }">
          <div>
            <div class="font-weight-medium">{{ item.guest?.full_name }}</div>
            <div class="text-caption text-medium-emphasis">{{ item.guest?.email }}</div>
          </div>
        </template>

        <template v-slot:item.room_number="{ item }">
          <div>
            <div class="font-weight-medium">{{ item.room?.room_number }}</div>
            <div class="text-caption text-medium-emphasis">{{ item.room?.type?.name }}</div>
          </div>
        </template>

        <template v-slot:item.check_in_date="{ item }">
          <div>
            <div>{{ formatDate(item.check_in_date) }}</div>
            <div class="text-caption text-medium-emphasis">{{ formatTime(item.check_in_date) }}</div>
          </div>
        </template>

        <template v-slot:item.check_out_date="{ item }">
          <div>
            <div>{{ formatDate(item.check_out_date) }}</div>
            <div class="text-caption text-medium-emphasis">{{ formatTime(item.check_out_date) }}</div>
          </div>
        </template>

        <template v-slot:item.total_amount="{ item }">
          <div class="text-right">
            <div class="font-weight-medium text-primary">
              Rp {{ formatCurrency(item.total_amount) }}
            </div>
          </div>
        </template>

        <template v-slot:item.status="{ item }">
          <v-chip
            :color="getStatusColor(item.status)"
            size="small"
            variant="flat"
          >
            {{ item.status.replace('_', ' ') }}
          </v-chip>
        </template>

        <template v-slot:item.actions="{ item }">
          <v-btn
            variant="text"
            size="small"
            @click="viewReservation(item.id)"
          >
            <v-icon>mdi-eye</v-icon>
            View
          </v-btn>

          <v-btn
            v-if="canEditReservation(item)"
            variant="text"
            size="small"
            color="secondary"
            @click="editReservation(item.id)"
          >
            <v-icon>mdi-pencil</v-icon>
            Edit
          </v-btn>

          <v-btn
            v-if="item.status === 'confirmed' && authStore.isStaff"
            variant="text"
            size="small"
            color="success"
            @click="checkInReservation(item)"
          >
            <v-icon>mdi-login</v-icon>
            Check-in
          </v-btn>

          <v-btn
            v-if="item.status === 'checked_in' && authStore.isStaff"
            variant="text"
            size="small"
            color="warning"
            @click="checkOutReservation(item)"
          >
            <v-icon>mdi-logout</v-icon>
            Check-out
          </v-btn>
        </template>
      </v-data-table>
    </v-card>

    <!-- Empty State -->
    <v-row v-if="reservations.length === 0 && !loading">
      <v-col cols="12" class="text-center py-12">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-calendar-blank</v-icon>
        <h3 class="text-h5 mb-2">No reservations found</h3>
        <p class="text-body-1 text-medium-emphasis mb-4">
          {{ hasFilters ? 'Try adjusting your filters' : 'Start by creating your first reservation' }}
        </p>
        <v-btn
          color="primary"
          prepend-icon="mdi-plus"
          to="/reservations/create"
        >
          Create Reservation
        </v-btn>
      </v-col>
    </v-row>

    <!-- Check-in Dialog -->
    <v-dialog v-model="checkInDialog" max-width="500">
      <v-card>
        <v-card-title class="text-h6">
          Check-in Reservation
        </v-card-title>
        <v-card-text>
          <p>Confirm check-in for reservation <strong>{{ selectedReservation?.reservation_code }}</strong>?</p>
          <div class="mt-4">
            <strong>Guest:</strong> {{ selectedReservation?.guest?.full_name }}<br>
            <strong>Room:</strong> {{ selectedReservation?.room?.room_number }}<br>
            <strong>Check-in:</strong> {{ formatDate(selectedReservation?.check_in_date) }}<br>
            <strong>Check-out:</strong> {{ formatDate(selectedReservation?.check_out_date) }}
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="checkInDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="success"
            variant="flat"
            @click="confirmCheckIn"
            :loading="processing"
          >
            Check-in
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Check-out Dialog -->
    <v-dialog v-model="checkOutDialog" max-width="500">
      <v-card>
        <v-card-title class="text-h6">
          Check-out Reservation
        </v-card-title>
        <v-card-text>
          <p>Confirm check-out for reservation <strong>{{ selectedReservation?.reservation_code }}</strong>?</p>
          <div class="mt-4">
            <strong>Guest:</strong> {{ selectedReservation?.guest?.full_name }}<br>
            <strong>Room:</strong> {{ selectedReservation?.room?.room_number }}<br>
            <strong>Total Amount:</strong> Rp {{ formatCurrency(selectedReservation?.total_amount || 0) }}
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="checkOutDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="warning"
            variant="flat"
            @click="confirmCheckOut"
            :loading="processing"
          >
            Check-out
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { format } from 'date-fns'
import api from '@/services/api'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const processing = ref(false)
const checkInDialog = ref(false)
const checkOutDialog = ref(false)
const selectedReservation = ref(null)

const reservations = ref([])

const filters = reactive({
  status: null,
  reservation_code: '',
  guest_name: ''
})

const statusOptions = [
  { title: 'Pending', value: 'pending' },
  { title: 'Confirmed', value: 'confirmed' },
  { title: 'Checked In', value: 'checked_in' },
  { title: 'Checked Out', value: 'checked_out' },
  { title: 'Cancelled', value: 'cancelled' }
]

const headers = [
  { title: 'Reservation Code', key: 'reservation_code', width: '150px' },
  { title: 'Guest', key: 'guest_name', width: '200px' },
  { title: 'Room', key: 'room_number', width: '120px' },
  { title: 'Check-in', key: 'check_in_date', width: '120px' },
  { title: 'Check-out', key: 'check_out_date', width: '120px' },
  { title: 'Amount', key: 'total_amount', width: '120px', align: 'end' },
  { title: 'Status', key: 'status', width: '120px' },
  { title: 'Actions', key: 'actions', width: '200px', sortable: false }
]

const hasFilters = computed(() => {
  return filters.status || filters.reservation_code || filters.guest_name
})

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

const formatTime = (dateString) => {
  if (!dateString) return ''
  try {
    return format(new Date(dateString), 'HH:mm')
  } catch {
    return ''
  }
}

const canEditReservation = (reservation) => {
  // Allow editing if user is staff/manager and reservation is not checked out or cancelled
  return authStore.isStaff &&
         !['checked_out', 'cancelled'].includes(reservation.status)
}

const loadReservations = async () => {
  try {
    loading.value = true

    // Build query parameters
    const params = {}
    if (filters.status) params.status = filters.status
    if (filters.reservation_code) params.reservation_code = filters.reservation_code
    if (filters.guest_name) params.guest_name = filters.guest_name

    const response = await api.get('/reservations', { params })
    reservations.value = response.data.data || []
  } catch (error) {
    console.error('Failed to load reservations:', error)
    // Show error notification
  } finally {
    loading.value = false
  }
}

const viewReservation = (reservationId) => {
  router.push(`/reservations/${reservationId}`)
}

const editReservation = (reservationId) => {
  router.push(`/reservations/${reservationId}/edit`)
}

const checkInReservation = (reservation) => {
  selectedReservation.value = reservation
  checkInDialog.value = true
}

const checkOutReservation = (reservation) => {
  selectedReservation.value = reservation
  checkOutDialog.value = true
}

const confirmCheckIn = async () => {
  if (!selectedReservation.value) return

  try {
    processing.value = true
    await api.post(`/reservations/${selectedReservation.value.id}/check-in`)

    // Update local reservation status
    selectedReservation.value.status = 'checked_in'

    checkInDialog.value = false
    selectedReservation.value = null

    // Reload reservations
    await loadReservations()

    // Show success notification
  } catch (error) {
    console.error('Failed to check-in reservation:', error)
    // Show error notification
  } finally {
    processing.value = false
  }
}

const confirmCheckOut = async () => {
  if (!selectedReservation.value) return

  try {
    processing.value = true
    await api.post(`/reservations/${selectedReservation.value.id}/check-out`)

    // Update local reservation status
    selectedReservation.value.status = 'checked_out'

    checkOutDialog.value = false
    selectedReservation.value = null

    // Reload reservations
    await loadReservations()

    // Show success notification
  } catch (error) {
    console.error('Failed to check-out reservation:', error)
    // Show error notification
  } finally {
    processing.value = false
  }
}

onMounted(() => {
  loadReservations()
})
</script>

<style scoped>
.v-data-table {
  background-color: transparent;
}
</style>