import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import businessesRouter from "./businesses";
import reviewsRouter from "./reviews";
import servicesRouter from "./services";
import productsRouter from "./products";
import portfolioRouter from "./portfolio";
import chatRouter from "./chat";
import paymentsRouter from "./payments";
import notificationsRouter from "./notifications";
import searchRouter from "./search";
import categoriesRouter from "./categories";
import analyticsRouter from "./analytics";
import adminRouter from "./admin";
import settingsRouter from "./settings";
import uploadRouter from "./upload";
import subscriptionRouter from "./subscription";
import savedRouter from "./saved";
import followingRouter from "./following";

const router: IRouter = Router();

router.use(healthRouter);

const v1 = Router();
v1.use('/auth', authRouter);
v1.use('/businesses', businessesRouter);
v1.use('/reviews', reviewsRouter);
v1.use('/services', servicesRouter);
v1.use('/products', productsRouter);
v1.use('/portfolio', portfolioRouter);
v1.use('/chat', chatRouter);
v1.use('/payments', paymentsRouter);
v1.use('/notifications', notificationsRouter);
v1.use('/search', searchRouter);
v1.use('/categories', categoriesRouter);
v1.use('/analytics', analyticsRouter);
v1.use('/admin', adminRouter);
v1.use('/settings', settingsRouter);
v1.use('/upload', uploadRouter);
v1.use('/subscription', subscriptionRouter);
v1.use('/saved', savedRouter);
v1.use('/following', followingRouter);

router.use('/v1', v1);

export default router;
