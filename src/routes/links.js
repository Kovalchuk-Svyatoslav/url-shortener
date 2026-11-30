const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,32}$/;
const RESERVED_CODES = new Set(['api', 'docs', 'health']);

function generateCode(length = 6) {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
}

function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatLink(row) {
  return {
    code: row.code,
    shortUrl: `${process.env.BASE_URL}/${row.code}`,
    originalUrl: row.original_url,
    clicks: row.clicks,
    createdAt: row.created_at,
  };
}

// POST /api/links — створити коротке посилання
router.post('/', async (req, res, next) => {
  try {
    const { originalUrl, alias } = req.body ?? {};

    if (!isValidHttpUrl(originalUrl)) {
      return res.status(400).json({ error: 'Invalid originalUrl: must be a valid http/https URL' });
    }

    if (alias !== undefined) {
      if (typeof alias !== 'string' || !ALIAS_REGEX.test(alias) || RESERVED_CODES.has(alias.toLowerCase())) {
        return res.status(400).json({ error: 'Invalid alias format (3-32 chars: letters, digits, _ or -)' });
      }

      try {
        const created = await db.one(
          'INSERT INTO links (code, original_url) VALUES ($1, $2) RETURNING *',
          [alias, originalUrl]
        );
        return res
          .status(201)
          .location(`/api/links/${created.code}`)
          .json(formatLink(created));
      } catch (err) {
        if (err.code === '23505') {
          return res.status(409).json({ error: 'Alias is already in use' });
        }
        throw err;
      }
    }

    // Автогенерація унікального 6-символьного коду з повторними спробами при колізії
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateCode(6);
      try {
        const created = await db.one(
          'INSERT INTO links (code, original_url) VALUES ($1, $2) RETURNING *',
          [code, originalUrl]
        );
        return res
          .status(201)
          .location(`/api/links/${created.code}`)
          .json(formatLink(created));
      } catch (err) {
        if (err.code !== '23505') throw err;
      }
    }

    return res.status(500).json({ error: 'Failed to generate unique code' });
  } catch (err) {
    return next(err);
  }
});

// GET /api/links — отримати перелік усіх посилань
router.get('/', async (req, res, next) => {
  try {
    const rows = await db.any('SELECT * FROM links ORDER BY created_at DESC');
    return res.status(200).json(rows.map(formatLink));
  } catch (err) {
    return next(err);
  }
});

// GET /api/links/:code — отримати інформацію про одне посилання
router.get('/:code', async (req, res, next) => {
  try {
    const row = await db.oneOrNone('SELECT * FROM links WHERE code = $1', [req.params.code]);
    if (!row) {
      return res.status(404).json({ error: 'Link not found' });
    }
    return res.status(200).json(formatLink(row));
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/links/:code — змінити оригінальну адресу
router.patch('/:code', async (req, res, next) => {
  try {
    const { originalUrl } = req.body ?? {};

    if (!isValidHttpUrl(originalUrl)) {
      return res.status(400).json({ error: 'Invalid originalUrl: must be a valid http/https URL' });
    }

    const updated = await db.oneOrNone(
      'UPDATE links SET original_url = $1 WHERE code = $2 RETURNING *',
      [originalUrl, req.params.code]
    );

    if (!updated) {
      return res.status(404).json({ error: 'Link not found' });
    }

    return res.status(200).json(formatLink(updated));
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/links/:code — видалити коротке посилання
router.delete('/:code', async (req, res, next) => {
  try {
    const result = await db.result('DELETE FROM links WHERE code = $1', [req.params.code]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }
    return res.sendStatus(204);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;