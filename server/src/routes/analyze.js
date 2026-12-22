import { Router } from 'express';
import { createAnalyzeController } from '../controllers/analyzeController.js';

const router = Router();
router.post('/analyze', createAnalyzeController());

export default router;
