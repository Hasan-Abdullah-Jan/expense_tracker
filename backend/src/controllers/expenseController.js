import * as expenses from '../db/expenseRepository.js';
import { parseId, validateExpense, validateFilters } from '../validators/expenseValidator.js';

const notFound = (res) => res.status(404).json({ message: 'Expense not found' });

const invalid = (res, errors) =>
  res.status(400).json({ message: Object.values(errors).join('. '), errors });

// GET /api/expenses
export async function listExpenses(req, res, next) {
  try {
    const { values, errors } = validateFilters(req.query);
    if (errors) return invalid(res, errors);
    return res.status(200).json(await expenses.findAll(values));
  } catch (error) {
    return next(error);
  }
}

// GET /api/expenses/summary
export async function getSummary(req, res, next) {
  try {
    const { values, errors } = validateFilters(req.query);
    if (errors) return invalid(res, errors);
    return res.status(200).json(await expenses.summarize(values));
  } catch (error) {
    return next(error);
  }
}

// GET /api/expenses/:id
export async function getExpense(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const expense = id && (await expenses.findById(id));
    return expense ? res.status(200).json(expense) : notFound(res);
  } catch (error) {
    return next(error);
  }
}

// POST /api/expenses
export async function createExpense(req, res, next) {
  try {
    const { values, errors } = validateExpense(req.body);
    if (errors) return invalid(res, errors);
    const expense = await expenses.create(values);
    return res.status(201).location(`/api/expenses/${expense.id}`).json(expense);
  } catch (error) {
    return next(error);
  }
}

// PUT /api/expenses/:id replaces every field, PATCH changes only what is sent.
export async function updateExpense(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id || !(await expenses.findById(id))) return notFound(res);

    const { values, errors } = validateExpense(req.body, { partial: req.method === 'PATCH' });
    if (errors) return invalid(res, errors);

    // Null if another request deleted the record in the meantime.
    const expense = await expenses.update(id, values);
    return expense ? res.status(200).json(expense) : notFound(res);
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/expenses/:id
export async function deleteExpense(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const deleted = id && (await expenses.remove(id));
    return deleted
      ? res.status(200).json({ message: 'Expense deleted', id })
      : notFound(res);
  } catch (error) {
    return next(error);
  }
}
