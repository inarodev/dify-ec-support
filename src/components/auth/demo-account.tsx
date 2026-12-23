import { DEMO_PASSWORD, DEMO_USER } from "@/lib/demo-account";

const ACCOUNT = [
  { label: "デモ用ID", value: DEMO_USER },
  { label: "パスワード", value: DEMO_PASSWORD },
];

export function DemoAccount() {
  return (
    <dl className="flex flex-col gap-1 rounded-md border border-dashed border-primary/40 bg-accent/50 px-4 py-3 text-sm">
      {ACCOUNT.map(({ label, value }) => (
        <div key={label} className="flex gap-4">
          <dt className="w-18 text-muted-foreground">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
