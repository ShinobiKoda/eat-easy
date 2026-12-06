import Image from "next/image";
import { signInWithGoogle } from "../actions";

export function GoogleButton({ next }: { next?: string }) {
  return (
    <form action={signInWithGoogle}>
      {next && <input type="hidden" name="next" value={next} />}
      <button
        type="submit"
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-surface font-semibold text-fg transition hover:bg-hover focus-visible:outline-2 focus-visible:outline-plum-500"
      >
        <Image src="/images/google-icon.svg" alt="" width={20} height={20} />
        Continue with Google
      </button>
    </form>
  );
}

export function Divider() {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-fg-subtle">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
