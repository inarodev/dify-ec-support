import { Container } from "@/components/layout/container";
import { StaffHeader } from "@/components/layout/staff-header";
import { requireStaff } from "@/lib/auth";

export default async function StaffLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireStaff();

  return (
    <>
      <StaffHeader staff={staff} />
      <main id="main">
        <Container className="flex max-w-288 flex-col gap-6 py-8">
          {children}
        </Container>
      </main>
    </>
  );
}
