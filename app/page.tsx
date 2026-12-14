import SessionGate from "../src/frontend/SessionGate";
import Workspace from "../src/frontend/Workspace";

export default function Page() {
  return (
    <SessionGate>
      <Workspace />
    </SessionGate>
  );
}
