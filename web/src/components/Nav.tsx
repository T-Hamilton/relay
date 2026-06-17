"use client";

import Link from "next/link";

import { logout } from "@/store/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function Nav() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);

  return (
    <nav className="nav">
      <div className="brand">
        <Link href="/">
          <h1>Relay</h1>
        </Link>
        <span className="tag">Support &amp; Ops Console</span>
      </div>
      <div className="who">
        {user ? (
          <>
            <span>
              Signed in as <b>{user.username}</b>
            </span>
            <button className="btn ghost" onClick={() => dispatch(logout())}>
              Log out
            </button>
          </>
        ) : (
          <Link className="btn" href="/login">
            Log in
          </Link>
        )}
      </div>
    </nav>
  );
}
