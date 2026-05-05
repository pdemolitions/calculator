import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bcvRouter from "./bcv";

const router: IRouter = Router();

router.use(healthRouter);
router.use(bcvRouter);

export default router;
