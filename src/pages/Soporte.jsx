import Topbar from "../components/Topbar";
import TicketsPanel from "../components/TicketsPanel";

export default function Soporte() {
  return (
    <>
      <Topbar title="Soporte" />
      <div className="content" style={{ maxWidth: 980 }}>
        <TicketsPanel />
      </div>
    </>
  );
}
