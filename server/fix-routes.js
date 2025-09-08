const fs = require('fs');
const path = require('path');

// Lista de archivos de rutas a arreglar
const routeFiles = [
  'routes/exchange.js',
  'routes/shipments.js', 
  'routes/inventory.js',
  'routes/sales.js',
  'routes/dashboard.js'
];

function fixRouteFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Reemplazar referencias a req.user.userId
    content = content.replace(/req\.user\.userId/g, "'demo-user-123'");
    
    // Reemplazar WHERE user_id = $1 con WHERE 1=1
    content = content.replace(/WHERE user_id = \$1/g, 'WHERE 1=1');
    
    // Reemplazar AND user_id = $X con cadena vacía
    content = content.replace(/AND user_id = \$\d+/g, '');
    
    // Reemplazar parámetros que empiezan con req.user.userId
    content = content.replace(/\[req\.user\.userId/g, "['demo-user-123'");
    
    // Limpiar parámetros vacíos en arrays
    content = content.replace(/,\s*\]/g, ']');
    content = content.replace(/\[\s*,/g, '[');
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ ${filePath} arreglado`);
    
  } catch (error) {
    console.log(`❌ Error en ${filePath}:`, error.message);
  }
}

console.log('🔧 Arreglando todas las rutas...');

routeFiles.forEach(file => {
  const fullPath = path.join(__dirname, file);
  if (fs.existsSync(fullPath)) {
    fixRouteFile(fullPath);
  } else {
    console.log(`⚠️  Archivo no encontrado: ${file}`);
  }
});

console.log('✅ Todas las rutas arregladas');



