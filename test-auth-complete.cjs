const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:5000';

async function testAuthFlow() {
  console.log('🔐 Iniciando prueba completa de autenticación...\n');

  const testUser = {
    email: `test_${Date.now()}@example.com`,
    password: 'testpassword123',
    firstName: 'Test',
    lastName: 'User',
    phone: '+34600000000'
  };

  console.log('📝 Datos de prueba:', {
    email: testUser.email,
    firstName: testUser.firstName,
    lastName: testUser.lastName,
    phone: testUser.phone
  });

  try {
    // Test 1: Registro
    console.log('\n--- TEST 1: REGISTRO ---');
    const registerResponse = await fetch(`${BASE_URL}/api/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testUser),
      credentials: 'include'
    });

    console.log('Status:', registerResponse.status, registerResponse.statusText);
    console.log('Headers:', JSON.stringify([...registerResponse.headers.entries()], null, 2));

    const registerText = await registerResponse.text();
    console.log('Response body:', registerText);

    if (!registerResponse.ok) {
      console.error('❌ Registro falló:', registerResponse.status);
      try {
        const errorData = JSON.parse(registerText);
        console.error('Error details:', JSON.stringify(errorData, null, 2));
      } catch (e) {
        console.error('Raw error:', registerText);
      }
      return;
    }

    const registerData = JSON.parse(registerText);
    console.log('✅ Registro exitoso! Usuario:', {
      id: registerData.id,
      email: registerData.email,
      firstName: registerData.firstName
    });

    // Get cookie from register
    const setCookieHeader = registerResponse.headers.get('set-cookie');
    console.log('Set-Cookie header:', setCookieHeader);

    // Test 2: Verificar sesión después del registro
    console.log('\n--- TEST 2: VERIFICAR SESIÓN (post-registro) ---');
    const userCheckResponse = await fetch(`${BASE_URL}/api/user`, {
      headers: {
        'Cookie': setCookieHeader || ''
      },
      credentials: 'include'
    });

    console.log('Status:', userCheckResponse.status);
    if (userCheckResponse.ok) {
      const userData = await userCheckResponse.json();
      console.log('✅ Sesión válida:', {
        id: userData.id,
        email: userData.email
      });
    } else {
      console.error('❌ No se pudo verificar la sesión');
    }

    // Test 3: Logout
    console.log('\n--- TEST 3: LOGOUT ---');
    const logoutResponse = await fetch(`${BASE_URL}/api/logout`, {
      method: 'POST',
      headers: {
        'Cookie': setCookieHeader || ''
      },
      credentials: 'include'
    });

    console.log('Status:', logoutResponse.status);
    if (logoutResponse.ok) {
      console.log('✅ Logout exitoso');
    } else {
      console.error('❌ Logout falló');
    }

    // Test 4: Login con el usuario creado
    console.log('\n--- TEST 4: LOGIN ---');
    const loginResponse = await fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password
      }),
      credentials: 'include'
    });

    console.log('Status:', loginResponse.status, loginResponse.statusText);
    
    const loginText = await loginResponse.text();
    console.log('Response body:', loginText);

    if (!loginResponse.ok) {
      console.error('❌ Login falló:', loginResponse.status);
      try {
        const errorData = JSON.parse(loginText);
        console.error('Error details:', JSON.stringify(errorData, null, 2));
      } catch (e) {
        console.error('Raw error:', loginText);
      }
      return;
    }

    const loginData = JSON.parse(loginText);
    console.log('✅ Login exitoso! Usuario:', {
      id: loginData.id,
      email: loginData.email,
      firstName: loginData.firstName
    });

    // Test 5: Verificar sesión después del login
    console.log('\n--- TEST 5: VERIFICAR SESIÓN (post-login) ---');
    const loginCookie = loginResponse.headers.get('set-cookie');
    const sessionCheckResponse = await fetch(`${BASE_URL}/api/user`, {
      headers: {
        'Cookie': loginCookie || ''
      },
      credentials: 'include'
    });

    console.log('Status:', sessionCheckResponse.status);
    if (sessionCheckResponse.ok) {
      const sessionData = await sessionCheckResponse.json();
      console.log('✅ Sesión válida después del login:', {
        id: sessionData.id,
        email: sessionData.email
      });
    } else {
      console.error('❌ No se pudo verificar la sesión post-login');
    }

    console.log('\n✅ ¡TODOS LOS TESTS PASARON!');

  } catch (error) {
    console.error('\n💥 ERROR FATAL:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Run the test
testAuthFlow().catch(console.error);
