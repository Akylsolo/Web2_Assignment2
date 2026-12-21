import { randomUUID } from 'node:crypto';
import {
  ROOM_SORT_FIELDS,
  ROOM_TYPES,
  SORT_ORDERS,
} from '../lib/room-schema.js';
import { roomsRepository } from '../models/rooms.repository.js';
import { ConflictError, NotFoundError, ValidationError } from './errors.js';

const DEFAULT_PAGE_LIMIT = 6;
const MAX_PAGE_LIMIT = 50;

/**
 * Parses and validates positive integer pagination parameters.
 * @param {unknown} rawValue
 * @param {string} fieldName
 * @param {number} defaultValue
 * @param {number} maxValue
 * @returns {{ value: number, error?: string }}
 */
function parsePositiveInt(rawValue, fieldName, defaultValue, maxValue) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { value: defaultValue };
  }

  const trimmed = String(rawValue).trim();
  if (!/^\d+$/.test(trimmed)) {
    return { value: defaultValue, error: `${fieldName} must be a positive integer.` };
  }

  const parsed = Number(trimmed);
  if (parsed < 1 || parsed > maxValue) {
    return {
      value: defaultValue,
      error: `${fieldName} must be between 1 and ${maxValue}.`,
    };
  }

  return { value: parsed };
}

/**
 * Creates a rooms service backed by the given repository.
 * Encapsulates search, filter, sort, pagination, and business rules without HTTP details.
 *
 * @param {ReturnType<import('../models/rooms.repository.js').createRoomsRepository>} repo
 */
export function createRoomsService(repo = roomsRepository) {
  return {
    /**
     * Lists rooms with case-insensitive search, enum filtering, sorting, and optional pagination.
     * Throws ValidationError if query parameters are invalid.
     */
    async listRooms(query = {}) {
      const errors = {};

      const q = typeof query.q === 'string' ? query.q.trim() : '';
      const roomType = typeof query.roomType === 'string' ? query.roomType.trim() : '';
      const sort =
        typeof query.sort === 'string' && query.sort.trim() !== ''
          ? query.sort.trim()
          : 'createdAt';
      const order =
        typeof query.order === 'string' && query.order.trim() !== ''
          ? query.order.trim()
          : 'desc';

      if (roomType !== '' && !ROOM_TYPES.includes(roomType)) {
        errors.roomType = `Invalid roomType "${roomType}". Allowed: ${ROOM_TYPES.join(', ')}.`;
      }

      if (!ROOM_SORT_FIELDS.includes(sort)) {
        errors.sort = `Invalid sort field "${sort}". Allowed: ${ROOM_SORT_FIELDS.join(', ')}.`;
      }

      if (!SORT_ORDERS.includes(order)) {
        errors.order = `Invalid sort order "${order}". Allowed: ${SORT_ORDERS.join(', ')}.`;
      }

      const pageCheck = parsePositiveInt(query.page, 'page', 1, 10000);
      if (pageCheck.error) {
        errors.page = pageCheck.error;
      }

      const limitCheck = parsePositiveInt(
        query.limit,
        'limit',
        DEFAULT_PAGE_LIMIT,
        MAX_PAGE_LIMIT
      );
      if (limitCheck.error) {
        errors.limit = limitCheck.error;
      }

      if (Object.keys(errors).length > 0) {
        throw new ValidationError('Invalid query parameters.', errors);
      }

      const allRooms = await repo.findAll();

      let filtered = allRooms;

      if (q !== '') {
        const needle = q.toLowerCase();
        filtered = filtered.filter((room) =>
          [room.roomNumber, room.name, room.amenities, room.description].some((val) =>
            String(val || '')
              .toLowerCase()
              .includes(needle)
          )
        );
      }

      if (roomType !== '') {
        filtered = filtered.filter((room) => room.roomType === roomType);
      }

      const direction = order === 'asc' ? 1 : -1;
      const sorted = [...filtered].sort((a, b) => {
        const valA = a[sort];
        const valB = b[sort];

        if (typeof valA === 'number' && typeof valB === 'number') {
          return (valA - valB) * direction;
        }

        return (
          String(valA ?? '').localeCompare(String(valB ?? ''), undefined, {
            sensitivity: 'base',
            numeric: true,
          }) * direction
        );
      });

      const total = sorted.length;
      const limit = limitCheck.value;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const page = Math.min(pageCheck.value, totalPages);
      const startIndex = (page - 1) * limit;
      const paginated = sorted.slice(startIndex, startIndex + limit);

      return {
        allFiltered: sorted,
        items: paginated,
        total,
        page,
        limit,
        totalPages,
        filters: { q, roomType, sort, order },
      };
    },

    /**
     * Finds a room by ID or throws NotFoundError.
     */
    async getRoomById(id) {
      const room = await repo.findById(id);
      if (!room) {
        throw new NotFoundError(`Room with id "${id}" was not found.`);
      }
      return room;
    },

    /**
     * Creates a new room after enforcing the unique roomNumber business rule.
     */
    async createRoom(data) {
      const existing = await repo.findAll();
      const normalizedNumber = data.roomNumber.trim().toLowerCase();

      const duplicate = existing.find(
        (room) => String(room.roomNumber || '').trim().toLowerCase() === normalizedNumber
      );

      if (duplicate) {
        throw new ConflictError(
          `Room number "${data.roomNumber}" is already assigned to "${duplicate.name}".`,
          {
            roomNumber: `Room number "${data.roomNumber}" already exists. Choose a unique room number.`,
          }
        );
      }

      const now = new Date().toISOString();
      const newRoom = {
        id: randomUUID(),
        roomNumber: data.roomNumber.trim(),
        name: data.name.trim(),
        roomType: data.roomType,
        status: data.status,
        capacity: data.capacity,
        hourlyRate: data.hourlyRate,
        floor: data.floor,
        availableFrom: data.availableFrom,
        amenities: (data.amenities || '').trim(),
        description: (data.description || '').trim(),
        createdAt: now,
        updatedAt: now,
      };

      return repo.create(newRoom);
    },

    /**
     * Updates an existing room after enforcing the unique roomNumber business rule.
     */
    async updateRoom(id, data) {
      const current = await repo.findById(id);
      if (!current) {
        throw new NotFoundError(`Room with id "${id}" was not found.`);
      }

      const existing = await repo.findAll();
      const normalizedNumber = data.roomNumber.trim().toLowerCase();

      const duplicate = existing.find(
        (room) =>
          room.id !== id &&
          String(room.roomNumber || '').trim().toLowerCase() === normalizedNumber
      );

      if (duplicate) {
        throw new ConflictError(
          `Room number "${data.roomNumber}" is already assigned to "${duplicate.name}".`,
          {
            roomNumber: `Room number "${data.roomNumber}" already exists. Choose a unique room number.`,
          }
        );
      }

      const updatedRoom = {
        ...current,
        roomNumber: data.roomNumber.trim(),
        name: data.name.trim(),
        roomType: data.roomType,
        status: data.status,
        capacity: data.capacity,
        hourlyRate: data.hourlyRate,
        floor: data.floor,
        availableFrom: data.availableFrom,
        amenities: (data.amenities || '').trim(),
        description: (data.description || '').trim(),
        updatedAt: new Date().toISOString(),
      };

      return repo.update(id, updatedRoom);
    },

    /**
     * Deletes a room by ID or throws NotFoundError.
     */
    async deleteRoom(id) {
      const removed = await repo.remove(id);
      if (!removed) {
        throw new NotFoundError(`Room with id "${id}" was not found.`);
      }
      return removed;
    },
  };
}

export const roomsService = createRoomsService();
