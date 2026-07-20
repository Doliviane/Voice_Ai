import CallsManager from "@/components/CallsManager";

export default function CallsPage() {
  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">Appels</h1>

      <p className="text-slate-500 mt-2">
        Gestion des conversations traitees par l&apos;assistant vocal IA
      </p>

      <CallsManager />
    </section>
  );
}
