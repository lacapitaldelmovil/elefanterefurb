const http = require('http');

// Test if Replit Sidecar endpoint is accessible
async function testSidecarEndpoint() {
  const SIDECAR_ENDPOINT = 'http://127.0.0.1:1106';
  
  console.log('🔍 Testing Replit Sidecar endpoint...\n');
  
  // Test credential endpoint
  try {
    const response = await fetch(`${SIDECAR_ENDPOINT}/credential`);
    const data = await response.json();
    console.log('✅ Credential endpoint accessible');
    console.log('   Response:', JSON.stringify(data).substring(0, 100) + '...');
  } catch (error) {
    console.error('❌ Credential endpoint failed:', error.message);
  }
  
  // Test token endpoint
  try {
    const response = await fetch(`${SIDECAR_ENDPOINT}/token`);
    const data = await response.json();
    console.log('✅ Token endpoint accessible');
    console.log('   Response:', JSON.stringify(data).substring(0, 100) + '...');
  } catch (error) {
    console.error('❌ Token endpoint failed:', error.message);
  }
  
  console.log('\n📊 Environment Variables:');
  console.log('   PUBLIC_OBJECT_SEARCH_PATHS:', process.env.PUBLIC_OBJECT_SEARCH_PATHS || 'Not set');
  console.log('   PRIVATE_OBJECT_DIR:', process.env.PRIVATE_OBJECT_DIR || 'Not set');
}

testSidecarEndpoint().catch(console.error);
