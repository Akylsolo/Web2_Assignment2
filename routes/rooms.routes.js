import { Router } from 'express';
import {
  createRoom,
  deleteRoom,
  listRoomsPage,
  showEditRoomForm,
  showNewRoomForm,
  showRoomPage,
  updateRoom,
} from '../controllers/rooms.controller.js';
import { roomSchema } from '../lib/room-schema.js';
import { loadItem } from '../middlewares/load-item.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.get('/', listRoomsPage);
router.get('/new', showNewRoomForm);
router.post('/', validate(roomSchema), createRoom);

router.get('/:id', loadItem, showRoomPage);
router.get('/:id/edit', loadItem, showEditRoomForm);
router.post('/:id', loadItem, validate(roomSchema), updateRoom);
router.post('/:id/delete', loadItem, deleteRoom);

export default router;
