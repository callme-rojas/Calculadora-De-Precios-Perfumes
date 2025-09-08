const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuración de Supabase
const supabaseUrl = 'https://qkeleyqyuavoyjrrscjq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFrZWxleXF5dWF2b3lqcnJzY2pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNDc2NjUsImV4cCI6MjA3MjkyMzY2NX0.tyLEqO8Ze8dK5HiZkYjyehrugU_xkQ6Z0n2HR1Rnj-k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSupabaseClient() {
  try {
    console.log('🔍 Probando cliente de Supabase...');
    
    // Probar conexión básica
    const { data, error } = await supabase
      .from('perfumes')
      .select('count', { count: 'exact', head: true });

    if (error) {
      console.log('⚠️  Error con cliente de Supabase:', error.message);
      console.log('💡 Esto puede ser normal si las tablas no existen o hay problemas de permisos');
      
      // Probar con una consulta más simple
      console.log('\n🔍 Probando consulta simple...');
      const { data: simpleData, error: simpleError } = await supabase
        .from('perfumes')
        .select('*')
        .limit(1);
        
      if (simpleError) {
        console.log('❌ Error en consulta simple:', simpleError.message);
      } else {
        console.log('✅ Consulta simple exitosa');
        console.log('📊 Datos:', simpleData);
      }
    } else {
      console.log('✅ Cliente de Supabase funcionando correctamente');
      console.log('📊 Perfumes en la base de datos:', data);
    }
    
  } catch (error) {
    console.error('❌ Error general:', error.message);
  }
}

testSupabaseClient();
