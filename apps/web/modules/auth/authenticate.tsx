import { useRouter } from "next/router";
import { useEffect } from "react";
import type { Anything } from "types";
import { useUserStore } from "../../store/user";

export const Authenticated = ({ children }: { children: React.ReactNode }) => {
  const user = useUserStore((state) => state.user);
  const { replace } = useRouter();

  useEffect(() => {
    if (!user)
      replace(`/app?cb=${encodeURIComponent(window.location.pathname)}`);
  }, [replace, user]);

  if (user) return <>{children}</>;

  return null;
};

export const Unauthenticated = ({
  children
}: {
  children: React.ReactNode;
}) => {
  const user = useUserStore((state) => state.user);
  const { replace, query } = useRouter();

  useEffect(() => {
    if (user)
      replace(new URLSearchParams(query as Anything).get("cb") ?? "/app/rooms");
  }, [replace, user, query]);

  if (!user) return <>{children}</>;

  return null;
};
