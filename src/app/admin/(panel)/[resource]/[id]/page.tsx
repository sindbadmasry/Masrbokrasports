import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getResource } from "@/lib/admin/resources";
import { initialValues } from "@/lib/admin/schema";
import { getNewsTagIds, getRecord, loadRelationOptions } from "@/lib/admin/queries";
import { requirePagePermission } from "@/lib/auth/session";
import { AdminHeader } from "@/components/admin/ui";
import { ResourceForm } from "@/components/admin/resource-form";
import { MatchManager } from "@/components/admin/match-manager";
import { StandingsManager } from "@/components/admin/standings-manager";
import { PollOptionsManager } from "@/components/admin/poll-options-manager";

type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ created?: string }> };

const PUBLIC_PATHS: Record<string, string> = {
  news: "/ar/news/",
  matches: "/ar/matches/",
  players: "/ar/team/players/",
  staff: "/ar/team/staff/",
  competitions: "/ar/competitions/",
  pages: "/ar/pages/",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getResource((await params).resource);
  return { title: r ? `تعديل ${r.singular}` : undefined };
}

export default async function EditResourcePage({ params, searchParams }: Props) {
  const { resource: key, id } = await params;
  const resource = getResource(key);
  if (!resource || resource.canEdit === false) notFound();
  await requirePagePermission(resource.permission);
  const record = await getRecord(resource, id);
  if (!record) notFound();

  const [options, tagIds] = await Promise.all([loadRelationOptions(resource), resource.key === "news" ? getNewsTagIds(id) : Promise.resolve(null)]);
  const initial = initialValues(resource, tagIds ? { ...record, tags: tagIds } : record);
  const publicHref = PUBLIC_PATHS[resource.key] && record.slug ? `${PUBLIC_PATHS[resource.key]}${record.slug}` : null;
  const { created } = await searchParams;
  const title = String(record.title_ar ?? record.name_ar ?? record.full_name_ar ?? record.question_ar ?? record.name ?? record.player_name ?? record.subject ?? resource.singular);

  return (
    <>
      <AdminHeader title={title} description={resource.description} back={{ href: `/admin/${resource.key}`, label: resource.title }} />
      {created && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-success/15 px-4 py-3 text-sm font-bold text-green-300">
          <CheckCircle2 size={18} /> تمت الإضافة بنجاح.
          {resource.key === "matches" && " يمكنك الآن إدارة التشكيلة والأحداث والإحصائيات بالأسفل."}
          {resource.key === "polls" && " أضف خيارات التصويت بالأسفل."}
          {resource.key === "competitions" && " أضف الفرق المشاركة بالأسفل."}
        </p>
      )}
      <ResourceForm resourceKey={resource.key} id={id} initial={initial} relationOptions={options} publicHref={publicHref} />
      {resource.key === "matches" && <MatchManager matchId={id} />}
      {resource.key === "competitions" && <StandingsManager competitionId={id} />}
      {resource.key === "polls" && <PollOptionsManager pollId={id} />}
    </>
  );
}
