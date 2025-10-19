const { scrypt, randomBytes } = require('crypto');
const { promisify } = require('util');

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

// Generar hash para la contraseña
hashPassword('lacapital123').then(hash => {
  console.log('Password: lacapital123');
  console.log('Hash:', hash);
  console.log('\nComando SQL:');
  console.log(`psql $DATABASE_URL -c "UPDATE users SET password_hash = '${hash}' WHERE email = 'admin@lacapital.es';"`);
});
