import { notFound } from "next/navigation";
import { Workspace } from "../../components/workspace";
import { sections } from "../../lib/navigation";
export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.some((s) => s.key === section)) notFound();
  return <Workspace section={section} />;
}
