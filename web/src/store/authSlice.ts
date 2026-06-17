// Auth via createAsyncThunk — the classic Redux async pattern.
// login() POSTs to Django's token endpoint, then loads the user profile.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { DEMO, DJANGO_API, TOKEN_KEY } from "@/lib/config";
import type { UserRef } from "@/lib/types";

const DEMO_USER: UserRef = {
  id: 1,
  username: "agent",
  first_name: "Demo",
  last_name: "Agent",
};

interface AuthState {
  token: string | null;
  user: UserRef | null;
  status: "idle" | "loading" | "failed";
  error: string | null;
}

const initialState: AuthState = {
  token: null,
  user: null,
  status: "idle",
  error: null,
};

interface Creds {
  username: string;
  password: string;
}
interface Session {
  token: string;
  user: UserRef;
}

export const login = createAsyncThunk<Session, Creds, { rejectValue: string }>(
  "auth/login",
  async ({ username, password }, { rejectWithValue }) => {
    if (DEMO) {
      if (username === "agent" && password === "relay12345") {
        if (typeof window !== "undefined")
          localStorage.setItem(TOKEN_KEY, "demo-token");
        return { token: "demo-token", user: DEMO_USER };
      }
      return rejectWithValue("Invalid username or password");
    }
    const res = await fetch(`${DJANGO_API}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) return rejectWithValue("Invalid username or password");
    const { token } = (await res.json()) as { token: string };

    const meRes = await fetch(`${DJANGO_API}/me/`, {
      headers: { Authorization: `Token ${token}` },
    });
    const user: UserRef = meRes.ok
      ? await meRes.json()
      : { id: 0, username, first_name: "", last_name: "" };

    if (typeof window !== "undefined") localStorage.setItem(TOKEN_KEY, token);
    return { token, user };
  }
);

// Restore a saved session on first load.
export const bootstrapAuth = createAsyncThunk<Session | null, void>(
  "auth/bootstrap",
  async () => {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    if (DEMO) return { token, user: DEMO_USER };
    const meRes = await fetch(`${DJANGO_API}/me/`, {
      headers: { Authorization: `Token ${token}` },
    });
    if (!meRes.ok) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return { token, user: await meRes.json() };
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.token = null;
      state.user = null;
      if (typeof window !== "undefined") localStorage.removeItem(TOKEN_KEY);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (s) => {
        s.status = "loading";
        s.error = null;
      })
      .addCase(login.fulfilled, (s, a) => {
        s.status = "idle";
        s.token = a.payload.token;
        s.user = a.payload.user;
      })
      .addCase(login.rejected, (s, a) => {
        s.status = "failed";
        s.error = a.payload ?? "Login failed";
      })
      .addCase(bootstrapAuth.fulfilled, (s, a) => {
        if (a.payload) {
          s.token = a.payload.token;
          s.user = a.payload.user;
        }
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
