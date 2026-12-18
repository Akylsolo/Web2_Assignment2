import { Router } from 'express';
import { showCalculatorPage } from '../controllers/calculator.controller.js';

const router = Router();

router.get('/', showCalculatorPage);

export default router;
