import {
  ROOM_SORT_FIELDS,
  ROOM_STATUSES,
  ROOM_STATUS_LABELS,
  ROOM_TYPES,
  ROOM_TYPE_LABELS,
  roomSchema,
} from '../lib/room-schema.js';
import { roomsService } from '../services/rooms.service.js';

const FLASH_MESSAGES = {
  created: 'Room created successfully.',
  updated: 'Room changes saved successfully.',
  deleted: 'Room deleted successfully.',
};

/**
 * Renders the home page (GET /) with domain overview and quick room statistics.
 */
export async function renderHome(_req, res) {
  const { allFiltered } = await roomsService.listRooms({ limit: 50 });
  const stats = {
    total: allFiltered.length,
    available: allFiltered.filter((r) => r.status === 'available').length,
    occupied: allFiltered.filter((r) => r.status === 'occupied').length,
    maintenance: allFiltered.filter((r) => r.status === 'maintenance').length,
  };

  res.render('home', {
    pageTitle: 'Coworking & Meeting Rooms — Home',
    stats,
    featuredRooms: allFiltered.slice(0, 3),
    roomTypeLabels: ROOM_TYPE_LABELS,
    roomStatusLabels: ROOM_STATUS_LABELS,
  });
}

/**
 * Renders the about page (GET /about) with student, group, and variant information.
 */
export function renderAbout(_req, res) {
  res.render('about', {
    pageTitle: 'About — Variant 21',
  });
}

/**
 * Renders the searchable, filterable, sortable, paginated room list page (GET /rooms).
 */
export async function listRoomsPage(req, res) {
  const result = await roomsService.listRooms(req.query);
  const msgKey = typeof req.query.msg === 'string' ? req.query.msg : '';

  res.render('rooms/list', {
    pageTitle: 'Rooms Directory — Coworking & Meeting Rooms',
    rooms: result.items,
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    filters: result.filters,
    flashMessage: FLASH_MESSAGES[msgKey] || null,
    roomTypes: ROOM_TYPES,
    roomTypeLabels: ROOM_TYPE_LABELS,
    roomStatusLabels: ROOM_STATUS_LABELS,
    sortFields: ROOM_SORT_FIELDS,
  });
}

/**
 * Returns the JSON array of rooms matching search, filter, and sort (GET /api/rooms).
 */
export async function listRoomsApi(req, res) {
  const result = await roomsService.listRooms(req.query);
  const hasPagination = Boolean(req.query.page || req.query.limit);
  res.json(hasPagination ? result.items : result.allFiltered);
}

/**
 * Renders the empty create room form (GET /rooms/new).
 */
export function showNewRoomForm(_req, res) {
  res.render('rooms/form', {
    pageTitle: 'Add New Room — Coworking & Meeting Rooms',
    mode: 'create',
    action: '/rooms',
    room: {
      roomNumber: '',
      name: '',
      roomType: 'meeting',
      status: 'available',
      capacity: '',
      hourlyRate: '',
      floor: '',
      availableFrom: '',
      amenities: '',
      description: '',
    },
    errors: {},
    formError: null,
    schema: roomSchema,
    roomTypes: ROOM_TYPES,
    roomStatuses: ROOM_STATUSES,
    roomTypeLabels: ROOM_TYPE_LABELS,
    roomStatusLabels: ROOM_STATUS_LABELS,
  });
}

/**
 * Creates a new room and responds with PRG 303 redirect (POST /rooms).
 */
export async function createRoom(req, res) {
  const created = await roomsService.createRoom(req.validatedBody);
  res.redirect(303, `/rooms/${created.id}?msg=created`);
}

/**
 * Renders a single room's details page (GET /rooms/:id).
 */
export function showRoomPage(req, res) {
  const msgKey = typeof req.query.msg === 'string' ? req.query.msg : '';
  res.render('rooms/show', {
    pageTitle: `${req.item.roomNumber} — ${req.item.name}`,
    room: req.item,
    flashMessage: FLASH_MESSAGES[msgKey] || null,
    roomTypeLabels: ROOM_TYPE_LABELS,
    roomStatusLabels: ROOM_STATUS_LABELS,
  });
}

/**
 * Returns a single room as JSON (GET /api/rooms/:id).
 */
export function showRoomApi(req, res) {
  res.json(req.item);
}

/**
 * Renders the pre-filled edit room form (GET /rooms/:id/edit).
 */
export function showEditRoomForm(req, res) {
  res.render('rooms/form', {
    pageTitle: `Edit ${req.item.roomNumber} — ${req.item.name}`,
    mode: 'edit',
    action: `/rooms/${req.item.id}`,
    room: req.item,
    errors: {},
    formError: null,
    schema: roomSchema,
    roomTypes: ROOM_TYPES,
    roomStatuses: ROOM_STATUSES,
    roomTypeLabels: ROOM_TYPE_LABELS,
    roomStatusLabels: ROOM_STATUS_LABELS,
  });
}

/**
 * Updates an existing room and responds with PRG 303 redirect (POST /rooms/:id).
 */
export async function updateRoom(req, res) {
  const updated = await roomsService.updateRoom(req.item.id, req.validatedBody);
  res.redirect(303, `/rooms/${updated.id}?msg=updated`);
}

/**
 * Deletes a room and responds with PRG 303 redirect to the list (POST /rooms/:id/delete).
 */
export async function deleteRoom(req, res) {
  await roomsService.deleteRoom(req.item.id);
  res.redirect(303, '/rooms?msg=deleted');
}
