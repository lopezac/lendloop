import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.daily(
  "Refresh date-dependent views",
  { hourUTC: 0, minuteUTC: 0 },
  internal.calendar.midnight,
);
export default crons;
