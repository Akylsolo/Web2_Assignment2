import { Router } from 'express';
import { renderAbout, renderHome } from '../controllers/rooms.controller.js';

const router = Router();

router.get('/', renderHome);
router.get('/about', renderAbout);

export default router;
