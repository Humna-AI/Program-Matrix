import express from 'express';
import { getPrograms, createProgram, updateProgram, deleteProgram } from '../controllers/programController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, requireRole(['admin', 'manager', 'executive']), getPrograms);
router.post('/', authenticateToken, requireRole(['admin', 'manager', 'executive']), createProgram);
router.patch('/:id', authenticateToken, requireRole(['admin', 'manager']), updateProgram);
router.delete('/:id', authenticateToken, requireRole(['admin', 'manager']), deleteProgram);

export default router;
