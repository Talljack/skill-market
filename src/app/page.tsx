import { HomeClient } from "@/components/home-client";
import { listSkills } from "@/lib/skills/registry";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialSkills = await listSkills();
  return <HomeClient initialSkills={initialSkills} />;
}
