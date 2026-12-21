import { roomsService } from '../services/rooms.service.js';

/**
 * Route middleware for :id routes.
 * Loads the room by req.params.id into req.item and res.locals.item,
 * or forwards NotFoundError to the central error handler.
 */
export async function loadItem(req, res, next) {
  const room = await roomsService.getRoomById(req.params.id);
  req.item = room;
  res.locals.item = room;
  next();
}
