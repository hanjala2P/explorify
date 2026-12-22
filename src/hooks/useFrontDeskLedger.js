import { useEffect, useState } from "react";
import { readCashLedger, readWalkInBookings } from "../utils/frontDeskStorage";

export function useFrontDeskLedger() {
  const [cashLedger, setCashLedger] = useState(() => readCashLedger());
  const [walkIns, setWalkIns] = useState(() => readWalkInBookings());

  useEffect(() => {
    const sync = () => {
      setCashLedger(readCashLedger());
      setWalkIns(readWalkInBookings());
    };

    window.addEventListener("frontdesk:updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("frontdesk:updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { cashLedger, walkIns };
}

export default useFrontDeskLedger;
