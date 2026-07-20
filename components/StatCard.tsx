type StatCardProps = {
  title: string;
  value: string;
  description?: string;
};

export default function StatCard({ title, value, description }: StatCardProps) {
  return (
    <div className="rounded-lg bg-white p-6 shadow-sm">
      <p className="text-slate-500">{title}</p>

      <h3 className="text-3xl font-bold mt-2 text-slate-900">
        {value}
      </h3>

      {description && (
        <p className="text-sm text-slate-400 mt-2">
          {description}
        </p>
      )}
    </div>
  );
}
