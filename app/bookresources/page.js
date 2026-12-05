import DesignPage from "../../components/DesignPage";
import * as page from "../../content/bookresources";

export const metadata = {
  title: "Unlock Your Free Reader Bonus | Peace Over Comfort",
  robots: { index: false },
};

export default function BookResourcesPage() {
  return <DesignPage page={page} />;
}
