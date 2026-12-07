import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { AuthAside } from "@/features/auth/components/auth-aside";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <Link href="/" className="w-fit">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</div>
      </main>
      <AuthAside />
    </div>
  );
}
