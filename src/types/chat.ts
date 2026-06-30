export type User = {
  id: string;
  /** The API keeps the legacy `username` key, but its value is always an email. */
  username: string;
  name: string;
  birthday: string | null;
  avatar_url: string | null;
  created_at: string;
  email?: string | null;
};

export type AuthSession = {
  access_token: string;
  token_type: "bearer" | string;
  expires_in: number;
  role: "admin" | "user" | string;
  user: User;
};

export type Message = {
  id: string;
  sender_id: string;
  receiver_id: string;
  text: string;
  created_at: string;
};

export type ChatSummary = {
  friend: User;
  last_message: Message | null;
  last_time: string | null;
};

export type RegisterInput = {
  /** Email address stored in the API's legacy `username` field. */
  username: string;
  password: string;
  display_name?: string;
};

export type LoginInput = {
  /** Email address stored in the API's legacy `username` field. */
  username: string;
  password: string;
};

export type ProfileInput = {
  name: string;
  birthday: string | null;
  avatar_url: string | null;
};
