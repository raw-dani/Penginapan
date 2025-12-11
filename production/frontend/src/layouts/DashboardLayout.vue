<template>
  <v-app>
    <!-- App Bar -->
    <v-app-bar app color="primary" dark>
      <v-app-bar-nav-icon @click="drawer = !drawer"></v-app-bar-nav-icon>

      <v-toolbar-title>Penginapan Management</v-toolbar-title>

      <v-spacer></v-spacer>

      <!-- User Menu -->
      <v-menu offset-y>
        <template v-slot:activator="{ props }">
          <v-btn icon v-bind="props">
            <v-avatar size="32">
              <v-icon>mdi-account</v-icon>
            </v-avatar>
          </v-btn>
        </template>

        <v-list>
          <v-list-item>
            <v-list-item-title>{{ authStore.userName }}</v-list-item-title>
          </v-list-item>
          <v-list-item>
            <v-list-item-subtitle>{{ authStore.userRole }}</v-list-item-subtitle>
          </v-list-item>
          <v-divider></v-divider>
          <v-list-item @click="handleLogout">
            <v-list-item-title>
              <v-icon class="me-2">mdi-logout</v-icon>
              Logout
            </v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- Navigation Drawer -->
    <v-navigation-drawer
      v-model="drawer"
      app
      temporary
      color="grey-lighten-4"
    >
      <v-list nav dense>
        <!-- Dashboard -->
        <v-list-item
          to="/"
          exact
          prepend-icon="mdi-view-dashboard"
        >
          <v-list-item-title>Dashboard</v-list-item-title>
        </v-list-item>

        <!-- Rooms -->
        <v-list-item
          v-if="authStore.isStaff"
          to="/rooms"
          prepend-icon="mdi-bed"
        >
          <v-list-item-title>Rooms</v-list-item-title>
        </v-list-item>

        <!-- Reservations -->
        <v-list-item
          v-if="authStore.isStaff"
          to="/reservations"
          prepend-icon="mdi-calendar-check"
        >
          <v-list-item-title>Reservations</v-list-item-title>
        </v-list-item>

        <!-- Users (Admin only) -->
        <v-list-item
          v-if="authStore.isAdmin"
          to="/users"
          prepend-icon="mdi-account-multiple"
        >
          <v-list-item-title>Users</v-list-item-title>
        </v-list-item>

        <!-- Reports -->
        <v-list-item
          v-if="authStore.isManager"
          to="/reports"
          prepend-icon="mdi-chart-line"
        >
          <v-list-item-title>Reports</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-navigation-drawer>

    <!-- Main Content -->
    <v-main>
      <v-container fluid>
        <router-view />
      </v-container>
    </v-main>

    <!-- Loading Overlay -->
    <v-overlay v-if="authStore.loading" opacity="0.8">
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      ></v-progress-circular>
    </v-overlay>
  </v-app>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const drawer = ref(false)

const handleLogout = async () => {
  try {
    await authStore.logout()
    router.push('/login')
  } catch (error) {
    console.error('Logout error:', error)
    // Force logout even if API call fails
    authStore.clearAuth()
    router.push('/login')
  }
}

onMounted(() => {
  // Initialize auth state
  authStore.initializeAuth()
})
</script>

<style scoped>
.v-app-bar {
  z-index: 1000;
}

.v-navigation-drawer {
  z-index: 999;
}
</style>