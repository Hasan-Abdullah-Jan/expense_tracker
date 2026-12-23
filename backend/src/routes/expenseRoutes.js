import { Router } from 'express';
import {
  createExpense, deleteExpense, getExpense, getSummary, listExpenses, updateExpense,
} from '../controllers/expenseController.js';

const router = Router();

router.route('/').get(listExpenses).post(createExpense);
// Must come before /:id, which would otherwise treat "summary" as an id.
router.get('/summary', getSummary);
router
  .route('/:id')
  .get(getExpense)
  .put(updateExpense)
  .patch(updateExpense)
  .delete(deleteExpense);

export default router;
