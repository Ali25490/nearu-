"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { localDb } from "@/lib/localdb";

export default function Forgot() {
  const [email, setEmail] = useState(""), [msg, setMsg] = useState("");
  const router = useRouter();
  const submit = async (e: any) => {
    e.preventDefault();
    const { error } = await localDb().auth.resetPasswordForEmail(email);
    if (error) return setMsg(error.message);
    router.push("/reset-password");
  };
  return (
    <div className="min-h-screen grid place-items-center p-5">
      <form onSubmit={submit} className="card p-8 w-full max-w-md">
        <Link href="/" className="font-extrabold text-xl">NearU.</Link>
        <h1 className="text-2xl font-extrabold mt-8">Reset your password</h1>
        <p className="text-sm muted mt-2">Local beta: no email is sent. Enter your account email and you&apos;ll be taken straight to choose a new password.</p>
        <input className="field mt-6" type="email" required placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} />
        <button className="btn btn-primary w-full mt-4">Continue</button>
        {msg && <p className="text-sm mt-4">{msg}</p>}
      </form>
    </div>
  );
}
