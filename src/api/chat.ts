import type {
    AuthSession,
    ChatSummary,
    LoginInput,
    Message,
    ProfileInput,
    RegisterInput,
    User,
} from "../types/chat";
import { ApiRequestError, apiRequest } from "./client";
import {
    mockAddFriend,
    mockChangePassword,
    mockGetChats,
    mockGetFriends,
    mockGetMessages,
    mockGetUser,
    mockLogin,
    mockRegister,
    mockSendMessage,
    mockUpdateProfile,
} from "./mockData";

const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCKS === "true";

export async function register(input: RegisterInput) {
  if (USE_MOCK_API) return mockRegister(input);
  return apiRequest<User>("/auth/register", {
    method: "POST",
    body: input,
    auth: false,
  });
}

export async function login(input: LoginInput) {
  if (USE_MOCK_API) return mockLogin(input.username, input.password);
  return apiRequest<AuthSession>("/auth/login", {
    method: "POST",
    body: input,
    auth: false,
  });
}

export async function getUser(userId: string) {
  if (USE_MOCK_API) return mockGetUser(userId);
  return apiRequest<User>(`/users/${userId}`);
}

export async function updateProfile(userId: string, input: ProfileInput) {
  if (USE_MOCK_API) return mockUpdateProfile(userId, input);
  return apiRequest<User>(`/users/${userId}`, {
    method: "PUT",
    body: input,
  });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  if (USE_MOCK_API) {
    return mockChangePassword(userId, currentPassword, newPassword);
  }
  try {
    return await apiRequest<{ message: string }>("/auth/change-password", {
      method: "POST",
      body: {
        current_password: currentPassword,
        new_password: newPassword,
      },
    });
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      throw new ApiRequestError(
        "目前伺服器尚未提供更改密碼功能",
        error.status,
      );
    }
    throw error;
  }
}

export async function getFriends(userId: string) {
  if (USE_MOCK_API) return mockGetFriends(userId);
  return apiRequest<User[]>(`/users/${userId}/friends`);
}

export async function addFriend(userId: string, friendIdentifier: string) {
  if (USE_MOCK_API) return mockAddFriend(userId, friendIdentifier);
  return apiRequest<{ message: string }>(`/users/${userId}/friends`, {
    method: "POST",
    body: { friend_id: friendIdentifier },
  });
}

export async function getChats(userId: string) {
  if (USE_MOCK_API) return mockGetChats(userId);
  // The currently deployed legacy API crashes on the chat-summary route.
  // Build the same summaries from its working friends and messages routes.
  const friends = await getFriends(userId);
  const chats = await Promise.all(
    friends.map(async (friend): Promise<ChatSummary> => {
      try {
        const messages = await getMessages(userId, friend.id);
        const lastMessage = messages.at(-1) ?? null;
        return {
          friend,
          last_message: lastMessage,
          last_time: lastMessage?.created_at ?? null,
        };
      } catch {
        // Keep the friend visible even if one legacy conversation is malformed.
        return {
          friend,
          last_message: null,
          last_time: null,
        };
      }
    }),
  );
  return chats.sort((first, second) =>
    (second.last_time ?? "").localeCompare(first.last_time ?? ""),
  );
}

export async function getMessages(userId: string, friendId: string) {
  if (USE_MOCK_API) return mockGetMessages(userId, friendId);
  return apiRequest<Message[]>(`/chats/${userId}/${friendId}/messages`);
}

export async function sendMessage(userId: string, friendId: string, text: string) {
  if (USE_MOCK_API) return mockSendMessage(userId, friendId, text);
  return apiRequest<Message>(`/chats/${userId}/${friendId}/messages`, {
    method: "POST",
    body: { sender_id: userId, text },
  });
}
