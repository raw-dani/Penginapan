<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <div class="d-flex justify-space-between align-center mb-6">
          <h1 class="text-h4">Room Management</h1>
          <v-btn
            v-if="authStore.isManager"
            color="primary"
            prepend-icon="mdi-plus"
            to="/rooms/create"
          >
            Add Room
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
          @update:model-value="loadRooms"
        ></v-select>
      </v-col>
      <v-col cols="12" md="3">
        <v-select
          v-model="filters.room_type_id"
          :items="roomTypes"
          item-title="name"
          item-value="id"
          label="Room Type"
          clearable
          @update:model-value="loadRooms"
        ></v-select>
      </v-col>
      <v-col cols="12" md="3">
        <v-text-field
          v-model="filters.room_number"
          label="Room Number"
          clearable
          @keyup.enter="loadRooms"
        ></v-text-field>
      </v-col>
      <v-col cols="12" md="3">
        <v-btn color="primary" @click="loadRooms">
          <v-icon>mdi-magnify</v-icon>
          Search
        </v-btn>
      </v-col>
    </v-row>

    <!-- Room Cards Grid -->
    <v-row>
      <v-col
        v-for="room in rooms"
        :key="room.id"
        cols="12"
        sm="6"
        md="4"
        lg="3"
      >
        <v-card class="room-card" hover>
          <v-img
            :src="room.image_url || '/placeholder-room.jpg'"
            height="200"
            cover
            class="room-image"
          >
            <template v-slot:placeholder>
              <v-row
                class="fill-height ma-0"
                align="center"
                justify="center"
              >
                <v-progress-circular indeterminate color="grey-lighten-5"></v-progress-circular>
              </v-row>
            </template>
          </v-img>

          <v-card-title class="room-title">
            <div>
              <div class="text-h6">{{ room.room_number }}</div>
              <div class="text-subtitle-1 text-medium-emphasis">{{ room.type?.name }}</div>
            </div>
            <v-spacer></v-spacer>
            <v-chip
              :color="getStatusColor(room.status)"
              size="small"
              variant="flat"
            >
              {{ room.status }}
            </v-chip>
          </v-card-title>

          <v-card-text>
            <div class="mb-2">
              <v-icon class="me-1">mdi-floor-plan</v-icon>
              Floor {{ room.floor }}
            </div>
            <div class="mb-2">
              <v-icon class="me-1">mdi-account-group</v-icon>
              Max {{ room.type?.max_occupancy }} guests
            </div>
            <div class="text-h6 text-primary font-weight-bold">
              Rp {{ formatCurrency(room.type?.base_price || 0) }}/night
            </div>
          </v-card-text>

          <v-card-actions>
            <v-btn
              variant="text"
              color="primary"
              @click="viewRoom(room.id)"
            >
              <v-icon>mdi-eye</v-icon>
              View
            </v-btn>
            <v-spacer></v-spacer>
            <v-btn
              v-if="authStore.isManager"
              variant="text"
              color="secondary"
              @click="editRoom(room.id)"
            >
              <v-icon>mdi-pencil</v-icon>
              Edit
            </v-btn>
            <v-btn
              v-if="authStore.isManager"
              variant="text"
              color="error"
              @click="deleteRoomConfirm(room)"
            >
              <v-icon>mdi-delete</v-icon>
              Delete
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <!-- Empty State -->
    <v-row v-if="rooms.length === 0 && !loading">
      <v-col cols="12" class="text-center py-12">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-bed-empty</v-icon>
        <h3 class="text-h5 mb-2">No rooms found</h3>
        <p class="text-body-1 text-medium-emphasis mb-4">
          {{ filters.status || filters.room_type_id || filters.room_number ? 'Try adjusting your filters' : 'Start by adding your first room' }}
        </p>
        <v-btn
          v-if="authStore.isManager"
          color="primary"
          prepend-icon="mdi-plus"
          to="/rooms/create"
        >
          Add First Room
        </v-btn>
      </v-col>
    </v-row>

    <!-- Loading -->
    <v-row v-if="loading">
      <v-col cols="12" class="text-center py-12">
        <v-progress-circular
          indeterminate
          size="64"
          color="primary"
        ></v-progress-circular>
        <p class="mt-4">Loading rooms...</p>
      </v-col>
    </v-row>

    <!-- Delete Confirmation Dialog -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-h6">
          Delete Room
        </v-card-title>
        <v-card-text>
          Are you sure you want to delete room <strong>{{ roomToDelete?.room_number }}</strong>?
          This action cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="flat"
            @click="deleteRoom"
            :loading="deleting"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api from '@/services/api'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const deleting = ref(false)
const deleteDialog = ref(false)
const roomToDelete = ref(null)

const rooms = ref([])
const roomTypes = ref([])

const filters = reactive({
  status: null,
  room_type_id: null,
  room_number: ''
})

const statusOptions = [
  { title: 'Available', value: 'available' },
  { title: 'Occupied', value: 'occupied' },
  { title: 'Maintenance', value: 'maintenance' },
  { title: 'Cleaning', value: 'cleaning' }
]

const getStatusColor = (status) => {
  const colors = {
    available: 'success',
    occupied: 'error',
    maintenance: 'warning',
    cleaning: 'info'
  }
  return colors[status] || 'grey'
}

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID').format(amount)
}

const loadRooms = async () => {
  try {
    loading.value = true

    // Build query parameters
    const params = {}
    if (filters.status) params.status = filters.status
    if (filters.room_type_id) params.room_type_id = filters.room_type_id
    if (filters.room_number) params.room_number = filters.room_number

    const response = await api.get('/rooms', { params })
    rooms.value = response.data.data || []
  } catch (error) {
    console.error('Failed to load rooms:', error)
    // Show error notification
  } finally {
    loading.value = false
  }
}

const loadRoomTypes = async () => {
  try {
    const response = await api.get('/rooms/types')
    roomTypes.value = response.data.data || []
  } catch (error) {
    console.error('Failed to load room types:', error)
  }
}

const viewRoom = (roomId) => {
  router.push(`/rooms/${roomId}`)
}

const editRoom = (roomId) => {
  router.push(`/rooms/${roomId}/edit`)
}

const deleteRoomConfirm = (room) => {
  roomToDelete.value = room
  deleteDialog.value = true
}

const deleteRoom = async () => {
  if (!roomToDelete.value) return

  try {
    deleting.value = true
    await api.delete(`/rooms/${roomToDelete.value.id}`)

    // Remove from local array
    const index = rooms.value.findIndex(r => r.id === roomToDelete.value.id)
    if (index > -1) {
      rooms.value.splice(index, 1)
    }

    deleteDialog.value = false
    roomToDelete.value = null

    // Show success notification
  } catch (error) {
    console.error('Failed to delete room:', error)
    // Show error notification
  } finally {
    deleting.value = false
  }
}

onMounted(() => {
  loadRooms()
  loadRoomTypes()
})
</script>

<style scoped>
.room-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.room-image {
  border-radius: 4px 4px 0 0;
}

.room-title {
  padding-bottom: 8px;
}

.room-title .v-chip {
  margin-left: 8px;
}
</style>