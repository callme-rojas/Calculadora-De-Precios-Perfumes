const https = require('https');

async function verifySupabaseURL() {
  console.log('🔍 Verificando URLs de Supabase...\n');
  
  const urls = [
    'https://qkeleyqyuavoyjrrscjq.supabase.co',
    'https://db.qkeleyqyuavoyjrrscjq.supabase.co',
    'https://api.qkeleyqyuavoyjrrscjq.supabase.co'
  ];
  
  for (const url of urls) {
    try {
      console.log(`🔍 Probando: ${url}`);
      
      const response = await new Promise((resolve, reject) => {
        const req = https.get(url, (res) => {
          resolve(res);
        });
        
        req.on('error', (err) => {
          reject(err);
        });
        
        req.setTimeout(5000, () => {
          req.destroy();
          reject(new Error('Timeout'));
        });
      });
      
      console.log(`✅ ${url} - Status: ${response.statusCode}`);
      
    } catch (error) {
      console.log(`❌ ${url} - Error: ${error.message}`);
    }
  }
  
  console.log('\n💡 Instrucciones:');
  console.log('1. Ve a tu dashboard de Supabase');
  console.log('2. Ve a Settings > Database');
  console.log('3. Copia la "Connection string" exacta');
  console.log('4. Verifica que sea la URL correcta');
}

verifySupabaseURL();
