import { Footer as FooterView } from "@/components/footer";
import { getPersonalInfo } from "@/lib/services/portfolio";

export default async function Footer() {
  return <FooterView info={await getPersonalInfo()} />;
}
