export const ROOM_TYPES = Object.freeze(['desk', 'pod', 'meeting', 'conference']);
export const ROOM_STATUSES = Object.freeze(['available', 'occupied', 'maintenance']);

export const ROOM_TYPE_LABELS = Object.freeze({
  desk: 'Hot Desk',
  pod: 'Focus Pod',
  meeting: 'Meeting Room',
  conference: 'Conference Hall',
});

export const ROOM_STATUS_LABELS = Object.freeze({
  available: 'Available',
  occupied: 'Occupied',
  maintenance: 'Maintenance',
});

export const ROOM_SORT_FIELDS = Object.freeze([
  'name',
  'hourlyRate',
  'capacity',
  'floor',
  'availableFrom',
  'createdAt',
]);

export const SORT_ORDERS = Object.freeze(['asc', 'desc']);

/**
 * Shared validation schema for creating and updating coworking/meeting rooms.
 * Consumed by validate(roomSchema) middleware and EJS form client-side attributes.
 */
export const roomSchema = Object.freeze({
  roomNumber: {
    label: 'Room Number',
    type: 'string',
    required: true,
    min: 2,
    max: 20,
  },
  name: {
    label: 'Room Name',
    type: 'string',
    required: true,
    min: 2,
    max: 120,
  },
  roomType: {
    label: 'Room Type',
    type: 'enum',
    required: true,
    values: ROOM_TYPES,
  },
  status: {
    label: 'Status',
    type: 'enum',
    required: true,
    values: ROOM_STATUSES,
  },
  capacity: {
    label: 'Capacity (seats)',
    type: 'integer',
    required: true,
    min: 1,
    max: 200,
  },
  hourlyRate: {
    label: 'Hourly Rate (KZT)',
    type: 'number',
    required: true,
    min: 500,
    max: 500000,
  },
  floor: {
    label: 'Floor',
    type: 'integer',
    required: true,
    min: 1,
    max: 50,
  },
  availableFrom: {
    label: 'Available From',
    type: 'date',
    required: true,
    min: '2020-01-01',
    max: '2035-12-31',
  },
  amenities: {
    label: 'Amenities',
    type: 'string',
    required: false,
    max: 200,
  },
  description: {
    label: 'Description',
    type: 'string',
    required: false,
    max: 500,
  },
});
