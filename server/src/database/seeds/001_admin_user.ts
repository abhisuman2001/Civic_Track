import { Knex } from 'knex';
import bcrypt from 'bcryptjs';

export async function seed(knex: Knex): Promise<void> {
  // Check if admin user already exists
  const existingAdmin = await knex('users').where('username', 'admin').first();
  
  if (!existingAdmin) {
    // Insert admin user only if it doesn't exist
    const hashedPassword = await bcrypt.hash('admin123', 12);
    
    await knex('users').insert([
      {
        email: 'admin@civictrack.com',
        username: 'admin',
        password: hashedPassword,
        full_name: 'System Administrator',
        phone: '+1234567890',
        role: 'admin',
        is_verified: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);
  }
}
