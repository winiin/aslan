const db = require('../db');
const { summarizeDistrictIssues } = require('../services/ai.service');

/** GET /api/districts — рейтинг районов */
async function listDistricts(req, res, next) {
  try {
    const result = await db.query(
      `SELECT d.*,
              COUNT(r.id) FILTER (WHERE r.status NOT IN ('resolved','rejected')) AS open_count,
              COUNT(r.id) FILTER (WHERE r.priority = 'high' AND r.status NOT IN ('resolved','rejected')) AS high_priority_count
       FROM districts d
       LEFT JOIN reports r ON r.district_id = d.id
       GROUP BY d.id
       ORDER BY open_count DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

/** GET /api/districts/:id/ai-summary — сводка ИИ по проблемам района */
async function districtAiSummary(req, res, next) {
  try {
    const { id } = req.params;

    const districtResult = await db.query('SELECT name FROM districts WHERE id = $1', [id]);
    if (districtResult.rows.length === 0) {
      return res.status(404).json({ error: 'Район не найден' });
    }

    const reportsResult = await db.query(
      `SELECT description, category, priority FROM reports
       WHERE district_id = $1 AND status NOT IN ('resolved','rejected')
       ORDER BY created_at DESC LIMIT 30`,
      [id]
    );

    if (reportsResult.rows.length === 0) {
      return res.json({ summary: 'Открытых обращений нет — район в порядке.' });
    }

    const summary = await summarizeDistrictIssues(districtResult.rows[0].name, reportsResult.rows);
    res.json({ summary });
  } catch (err) {
    next(err);
  }
}

module.exports = { listDistricts, districtAiSummary };
