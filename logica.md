# Especificación del sistema web – Gestión de ventas de perfumes

> Autor: Franco Rojas  
> Fecha: 2025-09-04  

---

## 1. Propósito
Sistema web para registrar todas las etapas del negocio de reventa de perfumes entre EE. UU. y Bolivia, manejando operaciones en **USDT**, **USD (Zelle)** y **Bs**.

---

## 2. Objetivos
- Registrar cada etapa: compra de USDT, venta de USDT, compra de perfumes, envío internacional y reventa.  
- Manejar las tres monedas: Bs, USD y USDT.  
- Calcular el costo real por perfume incluyendo el envío por libra.  
- Obtener la ganancia por perfume individual y un resumen global.  
- Almacenar la información en una base de datos para consultas posteriores.

---

## 3. Entidades principales
- **ExchangeOperation**: operaciones de compra/venta de USDT.  
- **Perfume**: catálogo de productos.  
- **PurchaseOrder**: compras de perfumes en USD.  
- **Shipment**: envíos internacionales con costo por libra.  
- **InventoryLot**: control de inventario con costo unitario.  
- **Sale**: registro de ventas en Bs o USD.

---

## 4. Reglas de negocio
1. **Compra de USDT**: convertir Bs a USDT con registro de comisión.  
2. **Venta de USDT**: convertir USDT a USD con registro de comisión.  
3. **Compra de perfumes**: asignar costo unitario en USD.  
4. **Envío**: calcular costo por libra y prorratearlo a cada perfume.  
5. **Venta**: calcular utilidad comparando costo total vs precio de venta.  
6. El sistema debe registrar el tipo de cambio usado en cada operación.

---

## 5. Casos de uso
- Registrar compra de USDT y ver saldo neto.  
- Registrar venta de USDT y ver saldo en USD.  
- Registrar compra de perfumes y asignar costos.  
- Registrar envío internacional y prorratear costos por libra.  
- Registrar venta de un perfume en Bs o USD y calcular ganancia.  
- Consultar un reporte de ganancias por perfume e histórico global.

---

## 6. Interfaz de usuario
- **Dashboard**: ver KPIs (capital invertido, inventario, ventas, utilidad).  
- **Módulo Exchange**: registrar compras y ventas de USDT.  
- **Módulo Compras**: registrar pedidos de perfumes.  
- **Módulo Envíos**: registrar envíos y tarifas por libra.  
- **Módulo Ventas**: registrar ventas con moneda y cálculo de utilidad.  
- **Reportes**: exportar ganancias por producto y global.

---

## 7. Persistencia
- Base de datos relacional (ej. PostgreSQL/MySQL).  
- Tablas: `exchange_operations`, `perfumes`, `purchase_orders`, `shipments`, `inventory_lots`, `sales`.

---

## 8. Tecnologías sugeridas
- Frontend: React.  
- Backend: Node.js (Express) o Flask (Python).  
- Base de datos: PostgreSQL.  

---

## 9. Roadmap MVP
1. Autenticación básica.  
2. Registro de exchange (compra/venta USDT).  
3. Registro de compras y envíos.  
4. Control de inventario.  
5. Registro de ventas y cálculo de utilidad.  
6. Dashboard con métricas básicas.  

---

## 10. Glosario
- **USDT**: stablecoin usada como puente.  
- **Zelle**: método de pago en USD.  
- **FIFO**: método de costeo por defecto.  
- **COGS**: costo de mercancía vendida.

