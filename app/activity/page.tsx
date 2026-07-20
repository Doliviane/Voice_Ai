import ActivityFeed from "@/components/ActivityFeed";

export default function ActivityPage() {
  return (
    <section className="p-8">
      <h1 className="text-4xl font-bold text-slate-900">Activites</h1>

      <p className="mt-2 text-slate-500">
        Page dediee a la timeline des rendez-vous, appels, connexions,
        parametres et business.
      </p>

      <div className="mt-8">
        <ActivityFeed variant="full" />
      </div>
    </section>
  );
}
