const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createReservation,
  getReservations,
  updateReservation,
  updateReservationStatus
} = require('../controllers/reservationController');

router.use(protect);
router.post('/', createReservation);
router.get('/', getReservations);
router.put('/:id', updateReservation);
router.patch('/:id/status', updateReservationStatus);

module.exports = router;