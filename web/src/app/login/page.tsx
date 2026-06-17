"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { login } from "@/store/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { status, error, token } = useAppSelector((s) => s.auth);
  const [username, setUsername] = useState("agent");
  const [password, setPassword] = useState("relay12345");

  useEffect(() => {
    if (token) router.push("/");
  }, [token, router]);

  return (
    <main className="container">
      <div className="login-wrap panel">
        <h2 style={{ marginTop: 0 }}>Sign in to Relay</h2>
        <p className="hint">
          Demo agent prefilled: <code>agent / relay12345</code>
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            dispatch(login({ username, password }));
          }}
        >
          <div className="field">
            <label>Username</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button className="btn" type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Signing in…" : "Sign in"}
          </button>
          {error && <p className="error">{error}</p>}
        </form>
      </div>
    </main>
  );
}
