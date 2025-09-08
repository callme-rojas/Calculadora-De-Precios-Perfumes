# 🚀 Tutorial Completo: Deploy desde Cero

## 📊 **Estructura del Proyecto:**
- **Backend**: `server/` - API Node.js + Express + PostgreSQL
- **Frontend**: `client/` - React + Tailwind CSS
- **Base de datos**: Supabase (PostgreSQL)

---

## 🔧 **FASE 1: Preparar Backend**

### ✅ **Cambios realizados:**
1. **Simplificado package.json del servidor** - Solo scripts necesarios
2. **Removido código del frontend** - Solo API
3. **Creado render-backend.yaml** - Configuración para Render

### 📝 **Archivos modificados:**
- `server/package.json` - Scripts simplificados
- `server/index.js` - Solo API, no frontend
- `render-backend.yaml` - Configuración de Render

---

## 🚀 **FASE 2: Deploy del Backend**

### **Paso 2.1: Subir a GitHub**
```bash
git add .
git commit -m "Preparar backend para deploy separado"
git push origin main
```

### **Paso 2.2: Crear servicio en Render**
1. Ve a https://render.com
2. Regístrate con GitHub
3. Click "New +" → "Web Service"
4. Conecta tu repositorio

### **Paso 2.3: Configuración del Backend**
- **Name**: `calculadora-de-precios-perfumes`
- **Environment**: `Node`
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`

### **Paso 2.4: Variables de entorno**
```env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://postgres.qkeleyqyuavoyjrrscjq:SSETrDVc9Ce9RtcM@aws-1-sa-east-1.pooler.supabase.com:5432/postgres
CORS_ORIGIN=https://calculadora-de-precios-perfumes-1.onrender.com
```

### **Paso 2.5: Deploy**
1. Click "Create Web Service"
2. Espera 5-10 minutos
3. Verifica: `https://calculadora-perfumes-api.onrender.com/api/health`

---

## 🎨 **FASE 3: Preparar Frontend**

### ✅ **Cambios realizados:**
1. **Creado render-frontend.yaml** - Configuración para Render
2. **Creado env-production.txt** - Variables de entorno

### 📝 **Archivos creados:**
- `render-frontend.yaml` - Configuración de Render
- `client/env-production.txt` - Variables de entorno

---

## 🎨 **FASE 4: Deploy del Frontend**

### **Paso 4.1: Subir a GitHub**
```bash
git add .
git commit -m "Preparar frontend para deploy separado"
git push origin main
```

### **Paso 4.2: Crear servicio en Render**
1. En Render Dashboard
2. Click "New +" → "Static Site"
3. Conecta tu repositorio

### **Paso 4.3: Configuración del Frontend**
- **Name**: `calculadora-perfumes-frontend`
- **Environment**: `Static Site`
- **Root Directory**: `client`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `build`

### **Paso 4.4: Variables de entorno**
```env
REACT_APP_API_URL=https://calculadora-perfumes-api.onrender.com/api
```

### **Paso 4.5: Deploy**
1. Click "Create Static Site"
2. Espera 5-10 minutos
3. Verifica: `https://calculadora-de-precios-perfumes-1.onrender.com`

---

## 🔍 **Verificación Final**

### **URLs importantes:**
- **Backend API**: `https://calculadora-de-precios-perfumes.onrender.com`
- **Frontend**: `https://calculadora-de-precios-perfumes-1.onrender.com`
- **Health Check**: `https://calculadora-de-precios-perfumes.onrender.com/api/health`

### **Endpoints de prueba:**
- `GET /api/health` - Estado del servidor
- `GET /api/perfumes` - Lista de perfumes
- `POST /api/perfumes` - Crear perfume

---

## 🛠️ **Solución de problemas**

### **Backend no conecta a base de datos:**
1. Verifica variables de entorno en Render
2. Revisa logs del servicio
3. Verifica que DATABASE_URL esté correcta

### **Frontend no carga:**
1. Verifica que REACT_APP_API_URL esté configurada
2. Revisa logs del build
3. Verifica que el backend esté funcionando

### **CORS errors:**
1. Verifica CORS_ORIGIN en el backend
2. Asegúrate de que apunte al frontend correcto

---

## 🎉 **Resultado Final**

✅ **Backend**: API funcionando en Render
✅ **Frontend**: Aplicación React funcionando en Render
✅ **Base de datos**: Conectada a Supabase
✅ **Comunicación**: Frontend → Backend → Base de datos

### **URLs finales:**
- **Frontend**: `https://calculadora-de-precios-perfumes-1.onrender.com`
- **Backend**: `https://calculadora-de-precios-perfumes.onrender.com`

¡Tu aplicación estará completamente desplegada y funcionando! 🚀
