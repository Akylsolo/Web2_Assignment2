import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MODELS_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOMS_PATH = resolve(MODELS_DIR, '..', 'data', 'rooms.json');

let writeQueue = Promise.resolve();

/**
 * Serializes file writes so concurrent mutations do not corrupt data/rooms.json.
 * @param {() => Promise<unknown>} task
 * @returns {Promise<unknown>}
 */
function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

/**
 * Reads all room records from the JSON data file.
 * @param {string} [filePath]
 * @returns {Promise<Array<object>>}
 */
async function readRoomsFile(filePath = DEFAULT_ROOMS_PATH) {
  let raw;
  try {
    raw = await readFile(filePath, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }

  if (raw.trim() === '') {
    return [];
  }

  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Rooms data file must contain a JSON array');
  }
  return parsed;
}

/**
 * Writes the full array of rooms to the JSON data file.
 * @param {Array<object>} rooms
 * @param {string} [filePath]
 * @returns {Promise<void>}
 */
async function writeRoomsFile(rooms, filePath = DEFAULT_ROOMS_PATH) {
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(rooms, null, 2)}\n`, 'utf8');
}

/**
 * Repository for persisting Coworking and Meeting Room records in JSON.
 * Uses only fs/promises; contains no HTTP or validation logic.
 */
export function createRoomsRepository(filePath = DEFAULT_ROOMS_PATH) {
  return {
    async findAll() {
      return readRoomsFile(filePath);
    },

    async findById(id) {
      const rooms = await readRoomsFile(filePath);
      return rooms.find((room) => room.id === id) || null;
    },

    async create(newRoom) {
      return enqueueWrite(async () => {
        const rooms = await readRoomsFile(filePath);
        rooms.push(newRoom);
        await writeRoomsFile(rooms, filePath);
        return newRoom;
      });
    },

    async update(id, updatedRoom) {
      return enqueueWrite(async () => {
        const rooms = await readRoomsFile(filePath);
        const index = rooms.findIndex((room) => room.id === id);
        if (index === -1) {
          return null;
        }
        rooms[index] = updatedRoom;
        await writeRoomsFile(rooms, filePath);
        return updatedRoom;
      });
    },

    async remove(id) {
      return enqueueWrite(async () => {
        const rooms = await readRoomsFile(filePath);
        const index = rooms.findIndex((room) => room.id === id);
        if (index === -1) {
          return null;
        }
        const [removed] = rooms.splice(index, 1);
        await writeRoomsFile(rooms, filePath);
        return removed;
      });
    },
  };
}

export const roomsRepository = createRoomsRepository();
