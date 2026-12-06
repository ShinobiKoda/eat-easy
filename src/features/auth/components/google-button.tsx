import Image from "next/image";
import { signInWithGoogle } from "../actions";

export function GoogleButton({ next }: { next?: string }) {
  return (
    <form action={signInWithGoogle}>
      {next && <input type="hidden" name="next" value={next} />}
      <button
        type="submit"
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-ink-200 bg-white font-semibold text-ink-800 transition hover:bg-ink-50 focus-visible:outline-2 focus-visible:outline-plum-500 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-50 dark:hover:bg-ink-700"
      >
        <Image src="/images/google-icon.svg" alt="" width={20} height={20} />
        Continue with Google
      </button>
    </form>
  );
}

export function Divider() {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-ink-400">
      <span className="h-px flex-1 bg-ink-200 dark:bg-ink-700" />
      or
      <span className="h-px flex-1 bg-ink-200 dark:bg-ink-700" />
    </div>
  );
}
