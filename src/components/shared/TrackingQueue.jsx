"use client";

import { useEffect } from "react";
import { startFailedEventQueue } from "@/lib/trackingQueue";

export default function TrackingQueue() {
  useEffect(() => startFailedEventQueue(), []);
  return null;
}
