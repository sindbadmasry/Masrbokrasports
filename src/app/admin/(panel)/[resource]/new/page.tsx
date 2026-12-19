import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getResource } from "@/lib/admin/resources";
import { initialValues } from "@/lib/admin/schema";
import { loadRelationOptions } from "@/lib/admin/queries";
import { requirePagePermission } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/ui";
import { ResourceForm } from "@/components/admin/resource-form";

type Props = { params: Promise<{ resource: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getResource((await params).resource);
  return { title: r ? `إضافة ${r.singular}` : undefined };
}

export default async function NewResourcePage({ params }: Props) {
  const resource = getResource((await params).resource);
  if (!resource || resource.canCreate === false) notFound();
  await requirePagePermission(resource.permission);
  const options = await loadRelationOptions(resource);
  return (
    <>
      <AdminHeader title={`إضافة ${resource.singular}`} description={resource.description} back={{ href: `/admin/${resource.key}`, label: resource.title }} />
      <ResourceForm resourceKey={resource.key} id={null} initial={initialValues(resource)} relationOptions={options} />
    </>
  );
}
