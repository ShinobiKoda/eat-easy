"use client";

import { cart } from "@/features/cart/store";
import { signOut } from "../actions";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut} onSubmit={() => cart.clear()}>
      <button type="submit" className={className}>Sign out</button>
    </form>
  );
}
