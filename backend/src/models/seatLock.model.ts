export interface SeatLock {
  id: string;
  user_id: string;
  seat_id: string;
  flight_id: string;
  expires_at: Date;
  created_at: Date;
}

export interface CreateSeatLockInput {
  userId: string;
  seatId: string;
  flightId: string;
}
