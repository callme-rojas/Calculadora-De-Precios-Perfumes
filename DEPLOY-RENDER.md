# 🚀 Deploy en Render - Calculadora de Perfumes

## 📋 **Preparación previa:**

### **1. Subir código a GitHub**
```bash
git add .
git commit -m "Preparar para deploy en Render"
git push origin main
```

### **2. Verificar archivos creados:**
- ✅ `render.yaml` - Configuración de Render
- ✅ `server/env-production.txt` - Variables de entorno
- ✅ `client/env-production.txt` - Variables del frontend
- ✅ Scripts de build actualizados

## 🔧 **Configuración en Render:**

### **Paso 1: Crear cuenta en Render**
1. Ve a https://render.com
2. Regístrate con tu cuenta de GitHub
3. Conecta tu repositorio

### **Paso 2: Crear Web Service**
1. Click en "New +" → "Web Service"
2. Conecta tu repositorio de GitHub
3. Configura el servicio:

**Configuración básica:**
- **Name**: `calculadora-perfumes-api`
- **Environment**: `Node`
- **Region**: `Oregon (US West)`
- **Branch**: `main`
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`

### **Paso 3: Variables de entorno**
En la sección "Environment Variables", agrega:

```env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://postgres.qkeleyqyuavoyjrrscjq:SSETrDVc9Ce9RtcM@aws-1-sa-east-1.pooler.supabase.com:5432/postgres
CORS_ORIGIN=https://calculadora-perfumes-api.onrender.com
```

### **Paso 4: Deploy**
1. Click en "Create Web Service"
2. Render comenzará a hacer build automáticamente
3. El proceso tomará 5-10 minutos

## 📝 **Configuración alternativa (usando render.yaml):**

Si prefieres usar el archivo `render.yaml`:

1. En Render, selecciona "Infrastructure as Code"
2. Conecta tu repositorio
3. Render detectará automáticamente el archivo `render.yaml`
4. Configurará todo automáticamente

## 🔍 **Verificación del deploy:**

### **1. Verificar logs**
- Ve a tu servicio en Render
- Click en "Logs" para ver el proceso de build
- Busca: "✅ Conectado a PostgreSQL (Supabase)"

### **2. Probar endpoints**
- **Health check**: `https://tu-app.onrender.com/api/health`
- **API perfumes**: `https://tu-app.onrender.com/api/perfumes`

### **3. Probar aplicación completa**
- Ve a `https://tu-app.onrender.com`
- Deberías ver la aplicación funcionando

## 🛠️ **Solución de problemas:**

### **Error de build:**
```bash
# Verificar que el build del frontend funcione localmente
cd client
npm run build
```

### **Error de conexión a base de datos:**
- Verifica que `DATABASE_URL` esté correctamente configurada
- Verifica que Supabase esté funcionando

### **Error de CORS:**
- Actualiza `CORS_ORIGIN` con la URL real de tu app
- Formato: `https://tu-app-name.onrender.com`

## 📊 **Configuración final:**

### **URLs importantes:**
- **Aplicación**: `https://calculadora-perfumes-api.onrender.com`
- **API**: `https://calculadora-perfumes-api.onrender.com/api`
- **Health check**: `https://calculadora-perfumes-api.onrender.com/api/health`

### **Variables de entorno en Render:**
```env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://postgres.qkeleyqyuavoyjrrscjq:SSETrDVc9Ce9RtcM@aws-1-sa-east-1.pooler.supabase.com:5432/postgres
CORS_ORIGIN=https://calculadora-perfumes-api.onrender.com
```

## 🎉 **¡Deploy completado!**

Una vez que el deploy esté listo:
1. ✅ Tu aplicación estará disponible 24/7
2. ✅ Base de datos conectada a Supabase
3. ✅ Frontend y backend funcionando juntos
4. ✅ SSL automático (HTTPS)
5. ✅ Auto-deploy en cada push a main

## 💡 **Consejos adicionales:**

- **Plan gratuito**: Tiene limitaciones de tiempo de inactividad
- **Logs**: Siempre revisa los logs si hay problemas
- **Variables**: Nunca subas credenciales al código
- **Backup**: Tu base de datos está en Supabase (segura)

¡Tu aplicación estará en línea! 🚀
