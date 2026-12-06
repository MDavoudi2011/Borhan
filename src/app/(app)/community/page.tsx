import type { Metadata } from "next";
import { CommunityFeed } from "@/components/community/community-feed";
import { COMMUNITY_COPY } from "@/data/community";

export const metadata: Metadata = {
  title: COMMUNITY_COPY.meta.feedTitle,
  description: COMMUNITY_COPY.meta.feedDescription,
};

export default function CommunityPage() {
  return <CommunityFeed />;
}

