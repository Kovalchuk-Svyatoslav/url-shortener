const express = require('express');
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const db = require('./db');
const linksRouter = require('./routes/links');

const app = express();

const specPath = path.join(__dirname, '..', 'openapi.yaml');
const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));

app.use(express.json());

// Інтерактивна документація Swagger UI зі специфікації openapi.yaml
app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

// Перевірка стану сервера та з'єднання з БД
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS connected');
    res.status(200).json({
      status: 'ok',
      database: 'connected',
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
    });
  }
});

// Маршрути керування посиланнями
app.use('/api/links', linksRouter);

module.exports = app;