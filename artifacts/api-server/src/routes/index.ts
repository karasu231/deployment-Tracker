import { Router, type IRouter } from "express";
import healthRouter from "./health";
import membersRouter from "./members";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(membersRouter);

export default router;
