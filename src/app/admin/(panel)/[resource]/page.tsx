import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getResource } from "@/lib/admin/resources";
import { requirePagePermission } from "@/lib/auth/session";
import { ResourceList } from "@/components/admin/resource-list";

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getResource((await params).resource)?.title };
}

export default async function ResourceListPage({ params, searchParams }: Props) {
  const resource = getResource((await params).resource);
  if (!resource) notFound();
  await requirePagePermission(resource.permission);
  return <ResourceList resource={resource} searchParams={await searchParams} />;
}
