import { Router } from 'express';
import { calculateApi } from '../controllers/calculator.controller.js';
import { listRoomsApi, showRoomApi } from '../controllers/rooms.controller.js';
import { loadItem } from '../middlewares/load-item.js';

const router = Router();

router.get('/rooms', listRoomsApi);
router.get('/rooms/:id', loadItem, showRoomApi);
router.get('/calculate', calculateApi);

export default router;
