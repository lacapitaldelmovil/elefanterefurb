// Script para generar hash de contraseña y actualizar usuario admin
import bcrypt from 'bcryptjs';

const password = 'Admin123!';

bcrypt.hash(password, 10).then(hash => {
  console.log('Hash generado para contraseña:', password);
  console.log('Hash:', hash);
  console.log('\nEjecuta este comando en la terminal:');
  console.log(`psql $DATABASE_URL -c "UPDATE users SET password_hash = '${hash}' WHERE email = 'admin@lacapital.es';"`);
});
