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

// Перехід за коротким посиланням з атомарним підрахунком кліків
app.get('/:code', async (req, res, next) => {
  try {
    const row = await db.oneOrNone(
      'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING original_url',
      [req.params.code]
    );

    if (!row) {
      return res.status(404).json({ error: 'Link not found' });
    }

    return res.redirect(302, row.original_url);
  } catch (err) {
    return next(err);
  }
});

// Обробка невідомих маршрутів (404)
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Глобальний обробник помилок
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Server error' });
});

module.exports = app;