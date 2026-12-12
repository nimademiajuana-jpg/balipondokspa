import { Router } from "express";
import { requireAdmin } from "../../lib/auth.js";
import { adminReservationsRouter } from "./reservations.js";
import { adminMasterRouter } from "./master.js";
import { adminReportsRouter } from "./reports.js";
import { adminCalendarRouter } from "./calendar.js";

export const adminRouter = Router();

adminRouter.use(async (req, _res, next) => {
  try {
    await requireAdmin(req);
    next();
  } catch (error) {
    next(error);
  }
});

adminRouter.use(adminReservationsRouter);
adminRouter.use(adminMasterRouter);
adminRouter.use(adminReportsRouter);
adminRouter.use(adminCalendarRouter);
