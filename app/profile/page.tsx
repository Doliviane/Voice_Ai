import ProfilePanel from "@/components/ProfilePanel";

export default function ProfilePage() {
  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">Profil</h1>

      <p className="mt-2 text-slate-500">
        Informations utilisateur, preferences et session active.
      </p>

      <ProfilePanel />
    </section>
  );
}
