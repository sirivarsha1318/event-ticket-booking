import { Request, Response } from 'express';
import { loginUser, registerUser } from './auth.service';

/** POST /api/auth/register */
export async function register(req: Request, res: Response): Promise<void> {
  const user = await registerUser(req.body);
  res.status(201).json({ user });
}

/** POST /api/auth/login */
export async function login(req: Request, res: Response): Promise<void> {
  const result = await loginUser(req.body.email, req.body.password);
  res.status(200).json(result);
}
