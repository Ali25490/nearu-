"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers";
import { PageHeading, Notice } from "@/components/ui";
import { localDb, exportLocalData, wipeLocalData } from "@/lib/localdb";

export default function Settings() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [msg, setMsg] = useState("");

  const changePassword = async () => {
    if (!user) return;
    await localDb().auth.resetPasswordForEmail(user.email);
    router.push("/reset-password");
  };
  const download = () => {
    const blob = new Blob([exportLocalData()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nearu-local-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Backup downloaded (password data is never included).");
  };
  const wipe = () => {
    if (!confirm("Erase ALL local NearU data in this browser (including accounts you created) and restore the original beta data?")) return;
    wipeLocalData();
    router.push("/login");
  };
  const resetDemo = async () => {
    if (!confirm("Reset only demo records to their original state? Accounts and data created by normal users are kept.")) return;
    const { error } = await localDb().rpc("reset_demo_data");
    setMsg(error ? error.message : "Demo data restored to its original state.");
  };

  return (
    <>
      <PageHeading eyebrow="PREFERENCES & PRIVACY" title="Settings" description="Manage account security, privacy and your local beta data." />
      <div className="card max-w-2xl p-6 space-y-5">
        <div>
          <div className="font-bold">Account security</div>
          <p className="text-sm muted mt-1">Change your password. This is a local beta, so no email is sent.</p>
          <button onClick={changePassword} disabled={!user} className="btn btn-secondary mt-3">Change password</button>
        </div>
        <hr className="border-line" />
        <div>
          <div className="font-bold">Location privacy</div>
          <p className="text-sm muted mt-1">NearU does not track your location. Manual search is always available.</p>
        </div>
        <hr className="border-line" />
        <div>
          <div className="font-bold">Local beta data</div>
          <p className="text-sm muted mt-1">All records live in this browser&apos;s storage only — nothing is sent to a server. Clearing your browser data removes them.</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={download} className="btn btn-secondary">Download backup (JSON)</button>
            {profile?.is_demo_account && <button onClick={resetDemo} className="btn btn-secondary">Reset demo data</button>}
            <button onClick={wipe} className="btn btn-secondary">Erase everything &amp; restore seed</button>
          </div>
        </div>
        {msg && <Notice>{msg}</Notice>}
      </div>
    </>
  );
}
