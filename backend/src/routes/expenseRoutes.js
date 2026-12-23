import { Router } from 'express';
import {
  createExpense, deleteExpense, getExpense, listExpenses, updateExpense,
} from '../controllers/expenseController.js';
import { requireDatabase } from '../middleware/requireDatabase.js';

const router = Router();

router.use(requireDatabase);

router.route('/').get(listExpenses).post(createExpense);
router
  .route('/:id')
  .get(getExpense)
  .put(updateExpense)
  .patch(updateExpense)
  .delete(deleteExpense);

export default router;
