const axios = require('axios');

async function testRoomUpdate() {
  try {
    const response = await axios.put('http://localhost:3001/api/rooms/1', {
      room_number: '101',
      room_type_id: 1,
      floor: 1,
      description: 'Standard room with city view',
      status: 'available',
      facility_ids: [1, 2, 3, 4]
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer dummy-token'
      }
    });
    
    console.log('Update successful:', response.data);
  } catch (error) {
    console.error('Update failed:', error.response?.data || error.message);
  }
}

testRoomUpdate();