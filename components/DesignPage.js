import FunnelScripts from "./FunnelScripts";

// Renders a page exactly as approved on the design board: its stylesheet plus its markup.
export default function DesignPage({ page }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: page.css }} />
      <div dangerouslySetInnerHTML={{ __html: page.html }} />
      <FunnelScripts />
    </>
  );
}
