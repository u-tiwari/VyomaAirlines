export interface Booking {
  id: string;
  user_id: string;
  flight_id: string;
  seat_id: string;
  payment_id: string;
  ticket_id: string;
  passenger_name: string;
  passenger_age: number;
  passenger_gender: string;
  passenger_passport: string;
  passenger_email: string;
  passenger_phone: string;
  booking_date: Date;
}

export interface CreateBookingInput {
  flightId: string;
  seatId: string;
  lockId: string;
  passenger: {
    fullName: string;
    age: number;
    gender: string;
    passportNumber: string;
    email: string;
    phone: string;
  };
  payment: {
    method: string;
    cardNumber: string;
    cvv: string;
    expiryMonth: string;
    expiryYear: string;
    cardholderName: string;
  };
}
