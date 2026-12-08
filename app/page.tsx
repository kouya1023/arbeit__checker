import { Suspense } from "react";
import HomeContent from "./components/home/HomeContent";

export default function Home() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}
