import { useSyncExternalStore } from "react";
import { getWorks, subscribe } from "../utils/freelanceStore";

/** All works, re-rendering whenever any screen changes one. */
const useFreelanceWorks = () => useSyncExternalStore(subscribe, getWorks, getWorks);

export default useFreelanceWorks;
