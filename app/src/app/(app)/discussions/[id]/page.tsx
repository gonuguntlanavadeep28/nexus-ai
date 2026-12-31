import { PostDetailClient } from "@/components/phase10/post-detail";
export const metadata = { title: "Discussion — NEXUS AI" };
export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PostDetailClient id={id} />;
}
