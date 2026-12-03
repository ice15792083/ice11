"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./client";

type AuthMode = "signIn" | "signUp";

export default function AuthPanel({
  historyCount,
}: {
  historyCount: number;
}) {
  const supabase = useMemo(createClient, []);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<AuthMode>("signIn");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!isMounted) return;

      if (error && error.name !== "AuthSessionMissingError") {
        setErrorMessage(error.message);
        return;
      }

      setUser(data.user);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setNotice(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");

    try {
      if (mode === "signIn") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        setUser(data.user);
        setNotice("เข้าสู่ระบบสำเร็จ");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          setMode("signIn");
          setNotice("สมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ");
        } else {
          setUser(data.user);
          setNotice("สมัครสมาชิกและเข้าสู่ระบบสำเร็จ");
        }
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setNotice(null);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setUser(null);
      setNotice("ออกจากระบบแล้ว");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "ออกจากระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-label="บัญชีผู้ใช้"
      className="rounded-2xl border border-slate-200 bg-white p-4"
    >
      {user ? (
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-700 font-bold text-white">
            {(user.email?.[0] ?? "U").toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-slate-900">
              {user.user_metadata?.display_name || "สมาชิก"}
            </h3>
            <p className="truncate text-xs text-slate-600">{user.email}</p>
            <p className="mt-1 text-xs text-slate-600">
              ใช้บริการ {historyCount} ครั้ง
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "กำลังออก..." : "ออกจากระบบ"}
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              {mode === "signIn" ? "เข้าสู่ระบบ" : "สร้างบัญชีใหม่"}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              {mode === "signIn"
                ? "เข้าสู่ระบบเพื่อจัดการบัญชีของคุณ"
                : "สมัครด้วยอีเมลและรหัสผ่าน"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                อีเมล
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-orange-700 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                รหัสผ่าน
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={
                  mode === "signIn" ? "current-password" : "new-password"
                }
                minLength={mode === "signUp" ? 8 : undefined}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-orange-700 focus:ring-2 focus:ring-orange-100"
              />
              {mode === "signUp" && (
                <p className="mt-1 text-[11px] text-slate-500">
                  รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร
                </p>
              )}
            </div>

            {errorMessage && (
              <p role="alert" className="text-xs text-red-700">
                {errorMessage}
              </p>
            )}
            {notice && (
              <p role="status" className="text-xs text-green-700">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-orange-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? "กำลังดำเนินการ..."
                : mode === "signIn"
                  ? "เข้าสู่ระบบ"
                  : "สมัครสมาชิก"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode((currentMode) =>
                currentMode === "signIn" ? "signUp" : "signIn",
              );
              setErrorMessage(null);
              setNotice(null);
            }}
            className="mt-3 w-full text-center text-xs font-semibold text-orange-800 hover:underline"
          >
            {mode === "signIn"
              ? "ยังไม่มีบัญชี? สมัครสมาชิก"
              : "มีบัญชีอยู่แล้ว? เข้าสู่ระบบ"}
          </button>
        </>
      )}

      {user && (
        <>
          {errorMessage && (
            <p role="alert" className="mt-3 text-xs text-red-700">
              {errorMessage}
            </p>
          )}
          {notice && (
            <p role="status" className="mt-3 text-xs text-green-700">
              {notice}
            </p>
          )}
        </>
      )}
    </section>
  );
}
