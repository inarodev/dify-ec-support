import { Container } from "@/components/layout/container";
import { SkipLink } from "@/components/layout/skip-link";
import { StaffHeader } from "@/components/layout/staff-header";
import { requireStaff } from "@/lib/auth";

export default async function StaffLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireStaff();

  return (
    <>
      <SkipLink />
      <StaffHeader staff={staff} />
      <main id="main" className="py-8">
        <Container className="flex flex-col gap-8">{children}</Container>
      </main>
    </>
  );
}
