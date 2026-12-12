import { Router } from 'express';
import { validateBody } from '../../middleware/validate';
import { login, register } from './auth.controller';
import { registerSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), register);
authRouter.post('/login', login);
