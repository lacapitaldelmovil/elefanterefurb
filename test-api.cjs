#!/usr/bin/env node
const fetch = require('node-fetch');

async function testAdminEndpoints() {
  try {
    const base = 'http://localhost:5000';
    const email = 'admin@refurbswap.com';
    const password = 'Admin123!';
    
    console.log('1️⃣ Login como admin...\n');
    
    let res = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    
    const setCookieHeader = res.headers.get('set-cookie');
    console.log('Login status:', res.status);
    console.log('Set-Cookie:', setCookieHeader ? 'Presente ✅' : 'Ausente ❌');
    
    if (res.status !== 200) {
      console.log('❌ Login falló');
      return;
    }
    
    const user = await res.json();
    console.log('Usuario:', user.email, '- isAdmin:', user.isAdmin, '\n');
    
    const cookie = setCookieHeader?.split(';')[0];
    
    if (!cookie) {
      console.log('❌ No se pudo obtener la cookie');
      return;
    }
    
    console.log('2️⃣ Probando endpoints...\n');
    
    const endpoints = [
      '/api/admin/stats',
      '/api/admin/users', 
      '/api/admin/orders',
      '/api/admin/trade-ins'
    ];
    
    for (const endpoint of endpoints) {
      res = await fetch(`${base}${endpoint}`, {
        headers: { 'Cookie': cookie }
      });
      
      const status = res.status;
      console.log(`${status === 200 ? '✅' : '❌'} ${endpoint}: ${status}`);
      
      if (status !== 200) {
        const error = await res.text();
        console.log(`   Error: ${error}`);
      } else {
        const data = await res.json();
        if (Array.isArray(data)) {
          console.log(`   Array: ${data.length} elementos`);
        } else {
          console.log(`   Objeto: ${Object.keys(data).join(', ')}`);
        }
      }
      console.log('');
    }
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

testAdminEndpoints();
