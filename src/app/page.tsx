import { RinglinkPage } from "@/components/ringlink/ringlink-page";
import { redirectSignedInHome } from "@/server/signed-in-home";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ bande?: string }> }) {
  await redirectSignedInHome();
  const { bande } = await searchParams;
  return <RinglinkPage entry="app" band={bande === "ivoire"} />;
}
