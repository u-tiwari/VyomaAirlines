export interface User {
  id: string;
  email: string;
  password_hash: string;
  phone: string;
  full_name: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserInput {
  email: string;
  password: string;
  phone: string;
  fullName: string;
}
