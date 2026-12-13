import { Navigation } from "@/components/navbar";
import Footer from "./Footer";
import ScrollProgress from "./ScrollProgress";
import SmoothScroll from "./SmoothScroll";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";

export default function ExhibitionLayout({ children }) {
  return (
    <SmoothScroll>
      <ScrollProgress />
      <Navigation />
      {children}
      <Footer />
      <ProgressiveBlur position="bottom" />
    </SmoothScroll>
  );
}
