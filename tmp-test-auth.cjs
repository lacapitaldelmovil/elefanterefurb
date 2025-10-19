const fetch = require('node-fetch');

async function run() {
  try {
    const base = 'http://localhost:5000';
    const email = `auto_test_${Date.now()}@example.com`;
    const password = 'testing123';

    console.log('1. Registering user:', email);
    let res = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, firstName: 'Auto', lastName: 'Test' }),
      credentials: 'include',
    });
    console.log('   Register status:', res.status);
    const registerBody = await res.text();
    console.log('   Register body:', registerBody);

    if (res.status !== 201) {
      console.error('❌ Registration failed!');
      return;
    }

    console.log('\n2. Logging in with same credentials');
    res = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    console.log('   Login status:', res.status);
    const loginBody = await res.text();
    console.log('   Login body:', loginBody);

    if (res.status !== 200) {
      console.error('❌ Login failed!');
    } else {
      console.log('✅ Login successful!');
    }
  } catch (err) {
    console.error('Error', err);
  }
}

run();
