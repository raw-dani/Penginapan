const axios = require('axios');

async function testFacilityCreate() {
  try {
    const response = await axios.post('http://localhost:3001/api/facilities', {
      name: 'Pool',
      description: 'Swimming pool access',
      icon: 'pool'
    });
    
    console.log('Create successful:', response.data);
  } catch (error) {
    console.error('Create failed:', error.response?.data || error.message);
  }
}

testFacilityCreate();