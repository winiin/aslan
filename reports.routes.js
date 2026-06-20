const db = require('../db');
const { classifyReport } = require('../services/ai.service');

/**
 * POST /api/reports
 * Житель создаёт обращение. Сохраняем сразу, затем асинхронно классифицируем через ИИ.
 */
async function createReport(req, res, next) {
  try {
    const { description, district_id, latitude, longitude, photo_url } = req.body;
    const userId = req.user?.id ?? null;

    if (!description || !district_id) {
      return res.status(400).json({ error: 'description и district_id обязательны' });
    }

    const insertResult = await db.query(
      `INSERT INTO reports (user_id, district_id, description, photo_url, latitude, longitude, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending_ai')
       RETURNING *`,
      [userId, district_id, description, photo_url ?? null, latitude ?? null, longitude ?? null]
    );

    const report = insertResult.rows[0];

    // Классификация через Claude. В проде вынести в очередь (BullMQ/SQS),
    // здесь — синхронно для простоты демо.
    try {
      const aiResult = await classifyReport(description);

      const updated = await db.query(
        `UPDATE reports
         SET category = $1, priority = $2, suggested_department = $3,
             ai_summary = $4, ai_confidence = $5, status = 'classified', classified_at = now()
         WHERE id = $6
         RETURNING *`,
        [
          aiResult.category,
          aiResult.priority,
          aiResult.suggested_department,
          aiResult.summary,
          aiResult.confidence,
          report.id,
        ]
      );

      await db.query(
        `UPDATE districts SET open_reports_count = open_reports_count + 1, updated_at = now()
         WHERE id = $1`,
        [district_id]
      );

      return res.status(201).json(updated.rows[0]);
    } catch (aiError) {
      console.error('Ошибка ИИ-классификации:', aiError.message);
      // Обращение всё равно сохранено, просто требует ручной категоризации
      return res.status(201).json({ ...report, ai_error: 'Классификация будет выполнена позже' });
    }
  } catch (err) {
    next(err);
  }
}

/** GET /api/reports — список с фильтрами (район, категория, статус) */
async function listReports(req, res, next) {
  try {
    const { district_id, category, status, priority } = req.query;
    const conditions = [];
    const params = [];

    if (district_id) {
      params.push(district_id);
      conditions.push(`district_id = $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (priority) {
      params.push(priority);
      conditions.push(`priority = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await db.query(
      `SELECT r.*, d.name AS district_name
       FROM reports r
       JOIN districts d ON d.id = r.district_id
       ${where}
       ORDER BY r.created_at DESC
       LIMIT 200`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/reports/:id/status — сотрудник акимата меняет статус */
async function updateStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ['pending_ai', 'classified', 'in_progress', 'resolved', 'rejected'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Недопустимый статус' });
    }

    const current = await db.query('SELECT status, district_id FROM reports WHERE id = $1', [id]);
    if (current.rows.length === 0) {
      return res.status(404).json({ error: 'Обращение не найдено' });
    }

    const resolvedAtClause = status === 'resolved' ? ', resolved_at = now()' : '';
    const updated = await db.query(
      `UPDATE reports SET status = $1, assigned_to = $2 ${resolvedAtClause} WHERE id = $3 RETURNING *`,
      [status, req.user?.id ?? null, id]
    );

    await db.query(
      `INSERT INTO report_status_history (report_id, old_status, new_status, changed_by)
       VALUES ($1, $2, $3, $4)`,
      [id, current.rows[0].status, status, req.user?.id ?? null]
    );

    if (status === 'resolved') {
      await db.query(
        `UPDATE districts SET open_reports_count = GREATEST(open_reports_count - 1, 0)
         WHERE id = $1`,
        [current.rows[0].district_id]
      );
    }

    res.json(updated.rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { createReport, listReports, updateStatus };
