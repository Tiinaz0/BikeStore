const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const equiposRoutes = require('./routes/equipos.routes');
const categoriasRoutes = require('./routes/categorias.routes');
const productosAdminRoutes = require('./routes/productos.routes');
const catalogoRoutes = require('./routes/catalogo.routes');
const pedidosRoutes = require('./routes/pedidos.routes');
const usuariosAdminRoutes = require('./routes/usuarios.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const errorHandler = require('./middlewares/error.middleaware');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Laboratorio CRUD API funciona!' });
});

app.use('/api/auth', authRoutes);
app.use('/api/equipos', equiposRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/admin/productos', productosAdminRoutes);
app.use('/api/productos', catalogoRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/admin/usuarios', usuariosAdminRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: 'Ruta no encontrada'
  });
});

app.use(errorHandler);

module.exports = app;