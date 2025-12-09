
import { Post, User, Comment, ClanChatMsg, DirectMessage } from "../types";

const API_BASE_URL =
  (typeof import.meta !== "undefined" &&
    (import.meta as any).env &&
    (import.meta as any).env.VITE_API_BASE_URL) ||
  "http://localhost:8000";

const TOKEN_KEY = "flux_token";
const USER_KEY = "flux_user";

const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const getStoredUser = (): User | null => {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
};

const storeSession = (token: string, user: User) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

// --- AUTH ---

export const registerUser = async (
  email: string,
  password: string,
  username: string
): Promise<User> => {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password, username }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to register");
  }

  const data = await res.json();
  const user = data.user as User;
  storeSession(data.access_token, user);
  return user;
};

export const loginUser = async (
  email: string,
  password: string
): Promise<User> => {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Invalid email or password");
  }

  const data = await res.json();
  const user = data.user as User;
  storeSession(data.access_token, user);
  return user;
};

export const logoutUser = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const getCurrentUser = (): User | null => {
  return getStoredUser();
};

// --- USERS / PROFILE ---

export const updateUserProfile = async (
  updates: Partial<User>
): Promise<User> => {
  const current = getStoredUser();
  if (!current) throw new Error("Not authenticated");

  const payload: any = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.avatar !== undefined) payload.avatar = updates.avatar;
  if (updates.bio !== undefined) payload.bio = updates.bio;
  if (updates.role !== undefined) payload.role = updates.role;
  if (updates.website !== undefined) payload.website = updates.website;
  if (updates.location !== undefined) payload.location = updates.location;

  const res = await fetch(`${API_BASE_URL}/users/${current.id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to update profile");
  }

  const user = (await res.json()) as User;
  storeSession(localStorage.getItem(TOKEN_KEY) || "", user);
  return user;
};

export const searchUsers = async (query: string): Promise<User[]> => {
  if (!query.trim()) return [];
  const res = await fetch(
    `${API_BASE_URL}/users/search?q=${encodeURIComponent(query)}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to search users");
  }

  const users = (await res.json()) as User[];
  // Mark following state optimistically if needed later
  return users;
};

export const followUser = async (userId: string): Promise<User> => {
  const current = getStoredUser();
  if (!current) throw new Error("Not authenticated");

  const res = await fetch(
    `${API_BASE_URL}/users/${userId}/follow?follower_id=${encodeURIComponent(
      current.id
    )}`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to follow user");
  }

  const user = (await res.json()) as User;
  return user;
};

export const unfollowUser = async (userId: string): Promise<User> => {
  const current = getStoredUser();
  if (!current) throw new Error("Not authenticated");

  const res = await fetch(
    `${API_BASE_URL}/users/${userId}/unfollow?follower_id=${encodeURIComponent(
      current.id
    )}`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to unfollow user");
  }

  const user = (await res.json()) as User;
  return user;
};

export const getFollowers = async (userId: string): Promise<User[]> => {
  const res = await fetch(`${API_BASE_URL}/users/${userId}/followers`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to get followers");
  }

  const users = (await res.json()) as User[];
  return users;
};

export const getFollowing = async (userId: string): Promise<User[]> => {
  const res = await fetch(`${API_BASE_URL}/users/${userId}/following`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to get following");
  }

  const users = (await res.json()) as User[];
  return users;
};

// --- POSTS / FEED ---

export const fetchPosts = async (): Promise<Post[]> => {
  const res = await fetch(`${API_BASE_URL}/posts`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to fetch posts");
  }

  const posts = (await res.json()) as Post[];
  return posts;
};

interface CreatePostInput {
  content: string;
  type: Post["type"];
  category?: Post["category"];
  image?: string;
  codeLanguage?: string;
}

export const createPost = async (input: CreatePostInput): Promise<Post> => {
  const current = getStoredUser();
  if (!current) throw new Error("Not authenticated");

  const payload = {
    user_id: parseInt(current.id, 10),
    content: input.content,
    type: input.type,
    category: input.category,
    image: input.image,
    codeLanguage: input.codeLanguage,
  };

  const res = await fetch(`${API_BASE_URL}/posts`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to create post");
  }

  const post = (await res.json()) as Post;
  return post;
};

export const likePost = async (postId: string): Promise<number> => {
  const res = await fetch(`${API_BASE_URL}/posts/${postId}/like`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to like post");
  }

  const data = await res.json();
  return data.likes as number;
};

export const repostPost = async (postId: string): Promise<number> => {
  const res = await fetch(`${API_BASE_URL}/posts/${postId}/repost`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to repost");
  }

  const data = await res.json();
  return data.reposts as number;
};

export const reportPost = async (
  postId: string,
  reason: string
): Promise<void> => {
  const res = await fetch(
    `${API_BASE_URL}/posts/${postId}/report?reason=${encodeURIComponent(
      reason
    )}`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to report post");
  }
};

export const commentOnPost = async (
  postId: string,
  content: string
): Promise<Comment> => {
  const current = getStoredUser();
  if (!current) throw new Error("Not authenticated");

  const payload = {
    user_id: parseInt(current.id, 10),
    content,
  };

  const res = await fetch(`${API_BASE_URL}/posts/${postId}/comments`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to add comment");
  }

  const comment = (await res.json()) as Comment;
  return comment;
};

export const updatePostComment = async (
  postId: string,
  commentId: string,
  content: string
): Promise<Comment> => {
  const payload = { content };

  const res = await fetch(
    `${API_BASE_URL}/posts/${postId}/comments/${commentId}`,
    {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to update comment");
  }

  const comment = (await res.json()) as Comment;
  return comment;
};

// --- CLANS (CHAT) ---

const normalizeClanId = (clanId: string): number => {
  const match = clanId.match(/\d+/);
  if (match) return parseInt(match[0], 10);
  const asInt = parseInt(clanId, 10);
  return Number.isNaN(asInt) ? 1 : asInt;
};

export const getClanMessages = async (
  clanId: string
): Promise<ClanChatMsg[]> => {
  const numericId = normalizeClanId(clanId);

  const res = await fetch(
    `${API_BASE_URL}/clans/${numericId}/messages`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to load clan messages");
  }

  const msgs = (await res.json()) as ClanChatMsg[];
  return msgs;
};

export const sendClanMessage = async (
  clanId: string,
  msg: ClanChatMsg
): Promise<ClanChatMsg> => {
  const numericId = normalizeClanId(clanId);
  const current = getStoredUser();

  const payload: any = {
    user_id: current ? parseInt(current.id, 10) : undefined,
    userName: msg.userName,
    avatar: msg.avatar,
    message: msg.message,
  };

  const res = await fetch(
    `${API_BASE_URL}/clans/${numericId}/messages`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.detail || "Failed to send clan message");
  }

  const created = (await res.json()) as ClanChatMsg;
  return created;
};

// --- DMs (still local / simulated) ---

export const simulateDMReply = async (
  chatId: string | null
): Promise<DirectMessage> => {
  // Simulate a typing delay
  await new Promise((resolve) => setTimeout(resolve, 1200));

  const randomReplies = [
    "Nice! Tell me more 👀",
    "Haha that's awesome 😄",
    "I'm totally stealing that idea 💡",
    "Let's ship it 🚀",
    "Ok but have you tried turning it off and on again?",
  ];

  const text =
    randomReplies[Math.floor(Math.random() * randomReplies.length)];

  const reply: DirectMessage = {
    id: Date.now().toString(),
    senderId: chatId || "bot",
    text,
    type: "text",
    timestamp: new Date(),
  };

  return reply;
};

// --- STORAGE / UPLOADS ---

export const uploadImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/upload/image`, {
    method: "POST",
    // Let the browser set the Content-Type with proper boundary
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Failed to upload image");
  }

  const data = await res.json();
  // Backend returns { url: "/uploads/xyz.png" }
  return data.url as string;
};
