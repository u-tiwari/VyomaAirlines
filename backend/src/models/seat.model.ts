export interface Seat {
  id: string;
  flight_id: string;
  seat_number: string;
  seat_class: 'economy' | 'business' | 'first';
  status: 'available' | 'locked' | 'booked';
  created_at: Date;
}

export interface SeatLayout {
  rows: number;
  columns: string[];
  aisles: number[];
}
