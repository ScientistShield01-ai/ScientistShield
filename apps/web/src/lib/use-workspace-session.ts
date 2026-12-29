"use client";

import type { CurrentUserProfile } from "@repo/contracts";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { resolveAuthenticatedSession } from "@/lib/auth-api";

export function useWorkspaceSession() {
  const router = useRouter();
  const [profile, setProfile] = useState<CurrentUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadSession = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const resolved = await resolveAuthenticatedSession();
      if (!resolved) {
        router.replace("/login");
        return;
      }
      setProfile(resolved.profile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify session against /api/v1/auth/me.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void reloadSession();
  }, [reloadSession]);

  return {
    profile,
    setProfile,
    loading,
    error,
    reloadSession,
  };
}
