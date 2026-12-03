const Reservation = require('../models/Reservation');

const VALID_SLOTS = [
  '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM',
  '01:00 PM', '01:30 PM',
  '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM',
  '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM',
  '07:00 PM', '07:30 PM',
  '08:00 PM', '08:30 PM',
  '09:00 PM', '09:30 PM'
];

function validateSlotAndDate(dateStr, timeStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error('Date must be in YYYY-MM-DD format.');
  }

  const todayStr = new Date().toISOString().split('T')[0];
  if (dateStr < todayStr) {
    throw new Error('Reservations cannot be made for past dates.');
  }

  if (!VALID_SLOTS.includes(timeStr)) {
    throw new Error('Time must be a valid 30-minute slot between 11:00 AM and 9:30 PM.');
  }
}

async function assignAvailableTable(date, time, requestedTable, excludeId = null) {
  const conflictQuery = {
    date,
    time,
    status: { $ne: 'Cancelled' }
  };
  if (excludeId) conflictQuery._id = { $ne: excludeId };

  const booked = await Reservation.find(conflictQuery);
  const takenTables = new Set(booked.map((r) => r.tableNumber));

  if (requestedTable) {
    if (takenTables.has(Number(requestedTable))) {
      throw new Error(`Table ${requestedTable} is already booked for ${date} at ${time}.`);
    }
    return Number(requestedTable);
  }

  for (let t = 1; t <= 20; t++) {
    if (!takenTables.has(t)) return t;
  }

  throw new Error(`No tables available for ${date} at ${time}.`);
}

// POST /api/reservations
exports.createReservation = async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      date,
      time,
      guests,
      tableNumber,
      reservationType = 'Standard Table',
      additionalRequirements = ''
    } = req.body;

    validateSlotAndDate(date, time);

    const guestCount = Number(guests);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100) {
      return res.status(400).json({ message: 'Guests must be between 1 and 100.' });
    }

    const assignedTable = await assignAvailableTable(date, time, tableNumber);

    const reservation = await Reservation.create({
      user: req.user.id,
      customerName: customerName || req.user.name,
      customerEmail: customerEmail || req.user.email,
      date,
      time,
      guests: guestCount,
      tableNumber: assignedTable,
      reservationType,
      additionalRequirements,
      status: 'Pending'
    });

    res.status(201).json(reservation);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// GET /api/reservations
exports.getReservations = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
    const reservations = await Reservation.find(filter).sort({ date: 1, time: 1 });
    res.json(reservations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve reservations.' });
  }
};

// PUT /api/reservations/:id (Update date, time, guests, event type, or notes)
exports.updateReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return res.status(404).json({ message: 'Reservation not found.' });

    if (req.user.role !== 'admin' && reservation.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied to this reservation.' });
    }

    const nextDate = req.body.date || reservation.date;
    const nextTime = req.body.time || reservation.time;
    const nextTable = req.body.tableNumber || reservation.tableNumber;

    validateSlotAndDate(nextDate, nextTime);
    const verifiedTable = await assignAvailableTable(nextDate, nextTime, nextTable, reservation._id);

    reservation.date = nextDate;
    reservation.time = nextTime;
    reservation.tableNumber = verifiedTable;
    if (req.body.guests !== undefined) reservation.guests = Number(req.body.guests);
    if (req.body.reservationType) reservation.reservationType = req.body.reservationType;
    if (req.body.additionalRequirements !== undefined) {
      reservation.additionalRequirements = req.body.additionalRequirements;
    }

    await reservation.save();
    res.json(reservation);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateReservationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Approved', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid reservation status.' });
    }

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return res.status(404).json({ message: 'Reservation not found.' });

    const isOwner = reservation.user.toString() === req.user.id;
    if (req.user.role !== 'admin') {
      if (!isOwner || status !== 'Cancelled') {
        return res.status(403).json({ message: 'Customers can only cancel their own reservations.' });
      }
    }

    reservation.status = status;
    await reservation.save();
    res.json(reservation);
  } catch (err) {
    res.status(400).json({ message: 'Failed to update reservation status.' });
  }
};