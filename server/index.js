const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

// Importar configuración de base de datos
const pool = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '50mb' }));

// Servir archivos estáticos (fotos subidas)
app.use('/uploads', express.static('uploads'));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servir archivos estáticos del frontend en producción
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
}

// Rutas
app.use('/api/auth', require('./routes/auth').router);
app.use('/api/exchange', require('./routes/exchange'));
app.use('/api/perfumes', require('./routes/perfumes-supabase'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'API de Calculadora de Perfumes funcionando',
    timestamp: new Date().toISOString()
  });
});

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Algo salió mal'
  });
});

// Ruta para servir el frontend en producción
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
  });
} else {
  // Ruta 404 para desarrollo
  app.use('*', (req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });
}

// Test de conexión a la base de datos al iniciar
async function testDatabaseConnection() {
  try {
    console.log('🔍 Probando conexión a la base de datos...');
    const result = await pool.query('SELECT NOW() as current_time');
    console.log('✅ Conexión a base de datos exitosa!');
    console.log('⏰ Hora del servidor:', result.rows[0].current_time);
  } catch (error) {
    console.error('❌ Error de conexión a la base de datos:', error.message);
    console.error('🔍 Detalles del error:', error);
  }
}

app.listen(PORT, async () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/api/health`);
  
  // Probar conexión a la base de datos
  await testDatabaseConnection();
});

