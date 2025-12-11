<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="6" lg="4" class="text-center">
        <v-card class="pa-8" elevation="8">
          <v-icon size="120" color="grey-lighten-1" class="mb-4">
            mdi-emoticon-sad-outline
          </v-icon>

          <h1 class="text-h3 mb-4">404</h1>
          <h2 class="text-h5 mb-6 text-medium-emphasis">
            Page Not Found
          </h2>

          <p class="text-body-1 mb-8 text-medium-emphasis">
            The page you're looking for doesn't exist or has been moved.
          </p>

          <v-btn
            color="primary"
            size="large"
            to="/"
            prepend-icon="mdi-home"
          >
            Go to Dashboard
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
// No script needed for this simple component
</script>

<style scoped>
.fill-height {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.v-card {
  border-radius: 16px !important;
}
</style>