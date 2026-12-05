import DesignPage from "../../components/DesignPage";
import * as page from "../../content/bookthankyou";

export const metadata = {
  title: "Your Reader Bonus is Ready | Peace Over Comfort",
  robots: { index: false },
};

export default function BookThankYouPage() {
  return <DesignPage page={page} />;
}
