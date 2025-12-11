<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

onMounted(() => {
  // Initialize authentication state
  authStore.initializeAuth()
})
</script>

<style>
/* Global styles */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  height: 100%;
  font-family: 'Roboto', sans-serif;
}

#app {
  min-height: 100vh;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #555;
}

/* Vuetify overrides */
.v-application {
  font-family: 'Roboto', sans-serif !important;
}

.v-card {
  border-radius: 8px !important;
}

.v-btn {
  border-radius: 8px !important;
  text-transform: none !important;
  font-weight: 500 !important;
}

/* Loading spinner */
.v-progress-circular {
  margin: 1rem;
}

/* Data table styling */
.v-data-table {
  border-radius: 8px;
}

.v-data-table .v-data-table__wrapper {
  border-radius: 8px;
}

/* Form styling */
.v-text-field .v-field {
  border-radius: 8px;
}

.v-select .v-field {
  border-radius: 8px;
}

/* Dialog styling */
.v-dialog .v-card {
  border-radius: 12px !important;
}

/* Chip styling */
.v-chip {
  border-radius: 16px !important;
}

/* Alert styling */
.v-alert {
  border-radius: 8px !important;
}

/* Tab styling */
.v-tabs .v-tab {
  text-transform: none !important;
  font-weight: 500 !important;
}

/* Navigation drawer */
.v-navigation-drawer {
  border-radius: 0 12px 12px 0 !important;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .v-app-bar {
    padding-left: 8px !important;
    padding-right: 8px !important;
  }

  .v-navigation-drawer {
    border-radius: 0 !important;
  }

  .v-card {
    margin: 8px !important;
  }
}

/* Custom utility classes */
.text-truncate-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.text-truncate-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Status colors */
.status-pending {
  background-color: #fff3e0 !important;
  color: #f57c00 !important;
}

.status-confirmed {
  background-color: #e3f2fd !important;
  color: #1976d2 !important;
}

.status-checked_in {
  background-color: #e8f5e8 !important;
  color: #388e3c !important;
}

.status-checked_out {
  background-color: #f3e5f5 !important;
  color: #7b1fa2 !important;
}

.status-cancelled {
  background-color: #ffebee !important;
  color: #d32f2f !important;
}

/* Animation classes */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.slide-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}
</style>
