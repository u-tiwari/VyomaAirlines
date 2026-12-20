export interface Flight {
  id: string;
  airline_name: string;
  flight_number: string;
  origin: string;
  destination: string;
  departure_time: Date;
  arrival_time: Date;
  base_price: number;
  aircraft_type: string;
  status: string;
  created_at: Date;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  passengers: number;
  class: 'economy' | 'business' | 'first';
}
