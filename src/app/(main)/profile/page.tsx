import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationToggle } from "@/components/ui/notification-toggle";
import { AvatarCard } from "@/features/profile/components/avatar-card";
import { AddressesSection } from "@/features/profile/components/addresses-section";
import { DietaryPreferencesCard } from "@/features/profile/components/dietary-preferences-card";
import { PasswordForm } from "@/features/profile/components/password-form";
import { ProfileDetailsForm } from "@/features/profile/components/profile-details-form";
import { ProfileSkeleton } from "@/features/profile/components/profile-skeleton";
import { getProfilePageData } from "@/features/profile/data";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

const dateFmt = new Intl.DateTimeFormat("en-NG", { month: "short", year: "numeric" });

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tight text-fg">Your profile</h1>
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </main>
  );
}

async function ProfileContent() {
  const { profile, hasPassword, addresses, stats } = await getProfilePageData();
  const card = "rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line";

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Account summary" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Paid orders", value: stats.orderCount.toLocaleString() },
          { label: "Total spent", value: formatMoney(stats.totalSpentKobo, stats.currency) },
          { label: "Active coupons", value: stats.activeCoupons.toLocaleString() },
          { label: "Member since", value: dateFmt.format(new Date(profile.createdAt)) },
        ].map((item) => (
          <div key={item.label} className="rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line">
            <p className="text-xs font-semibold tracking-wide text-fg-subtle uppercase">{item.label}</p>
            <p className="mt-1.5 font-display text-xl font-bold text-fg tabular-nums">{item.value}</p>
          </div>
        ))}
      </section>

      <section id="notifications" className={`${card} scroll-mt-24`}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">Order alerts</h2>
        <p className="mb-5 text-sm text-fg-subtle">
          Control desktop and browser notifications for live order status updates.
        </p>
        <NotificationToggle variant="card" />
      </section>

      <section className={card}>
        <h2 className="mb-5 font-display text-xl font-bold text-fg">Photo & identity</h2>
        <AvatarCard fullName={profile.fullName} email={profile.email} avatarUrl={profile.avatarUrl} />
        <div className="my-6 h-px bg-line" />
        <ProfileDetailsForm email={profile.email} fullName={profile.fullName} phone={profile.phone} />
      </section>

      <section id="addresses" className={`${card} scroll-mt-24`}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">Saved addresses</h2>
        <p className="mb-5 text-sm text-fg-subtle">Choose a default address for faster delivery checkout.</p>
        <AddressesSection addresses={addresses} />
      </section>

      <section id="dietary" className={`${card} scroll-mt-24`}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">Allergies &amp; dietary guardrails</h2>
        <p className="mb-5 text-sm text-fg-subtle">
          We check dish ingredients across menus and filter Smart Assistant picks around your selections.
        </p>
        <DietaryPreferencesCard
          initialAllergens={profile.allergens}
          initialDietaryTags={profile.dietaryTags}
        />
      </section>

      <section id="notifications" className={`${card} scroll-mt-24`}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">Order alerts</h2>
        <p className="mb-5 text-sm text-fg-subtle">
          Control desktop and browser notifications for live order status updates.
        </p>
        <NotificationToggle variant="card" />
      </section>

      <section className={card}>
        <h2 className="mb-1 font-display text-xl font-bold text-fg">
          {hasPassword ? "Change password" : "Set a password"}
        </h2>
        <p className="mb-5 text-sm text-fg-subtle">
          {hasPassword
            ? "Keep your account secure with a strong password."
            : "Add a password so you can sign in with email too."}
        </p>
        <PasswordForm hasPassword={hasPassword} />
      </section>
    </div>
  );
}
