import { query } from './pool.js';

const COLUMNS = `
  id, title, amount, category, date, type,
  created_at AS "createdAt", updated_at AS "updatedAt"
`;

export async function findAll({ category, type, search } = {}) {
  const conditions = [];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    conditions.push(sql.replace('?', `$${params.length}`));
  };

  if (category) add('category = ?', category);
  if (type) add('type = ?', type);
  // strpos, unlike ILIKE, treats % and _ in the search text as ordinary characters.
  if (search) add('strpos(lower(title), lower(?)) > 0', search);

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM expenses ${where} ORDER BY date DESC, id DESC`,
    params,
  );
  return rows;
}

export async function findById(id) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM expenses WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function create({ title, amount, category, date, type }) {
  const { rows } = await query(
    `INSERT INTO expenses (title, amount, category, date, type)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNS}`,
    [title, amount, category, date, type],
  );
  return rows[0];
}

/** Fields left out of `changes` keep their current value. */
export async function update(id, { title, amount, category, date, type }) {
  const { rows } = await query(
    `UPDATE expenses SET
       title      = COALESCE($2, title),
       amount     = COALESCE($3, amount),
       category   = COALESCE($4, category),
       date       = COALESCE($5, date),
       type       = COALESCE($6, type),
       updated_at = now()
     WHERE id = $1
     RETURNING ${COLUMNS}`,
    [id, title, amount, category, date, type],
  );
  return rows[0] ?? null;
}

export async function remove(id) {
  const { rowCount } = await query('DELETE FROM expenses WHERE id = $1', [id]);
  return rowCount > 0;
}
