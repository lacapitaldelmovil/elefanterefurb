const fetch = require('node-fetch');

async function testAdminLogin() {
  try {
    const base = 'http://localhost:5000';
    const email = 'admin@refurbswap.com';
    const password = 'Admin123!';

    console.log('1️⃣ Intentando login con usuario admin...\n');
    
    let res = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    
    console.log('Status:', res.status);
    
    if (res.status === 200) {
      const user = await res.json();
      console.log('\n✅ Login exitoso!\n');
      console.log('Usuario retornado:');
      console.log(JSON.stringify(user, null, 2));
      console.log('\n📋 Campos importantes:');
      console.log(`   - id: ${user.id}`);
      console.log(`   - email: ${user.email}`);
      console.log(`   - firstName: ${user.firstName}`);
      console.log(`   - lastName: ${user.lastName}`);
      console.log(`   - isAdmin: ${user.isAdmin} ${user.isAdmin ? '✅' : '❌'}`);
      console.log(`   - role: ${user.role}`);
      
      if (!user.isAdmin) {
        console.log('\n⚠️  PROBLEMA: isAdmin es false o undefined!');
      } else {
        console.log('\n✅ El campo isAdmin está correcto!');
      }
    } else {
      const error = await res.text();
      console.log('\n❌ Login falló!');
      console.log('Error:', error);
    }
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

testAdminLogin();
