import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { authService } from './auth.service';
import {
  ChangePasswordInput,
  LoginInput,
  LoginMobileInput,
  LogoutInput,
  RefreshInput,
} from './auth.schema';

export class AuthController {
  login = async (req: Request, res: Response) => {
    const result = await authService.login(req.body as LoginInput);
    return sendSuccess(res, result, 'Login successful');
  };

  loginMobile = async (req: Request, res: Response) => {
    const result = await authService.loginMobile(req.body as LoginMobileInput);
    return sendSuccess(res, result, 'Login successful');
  };

  refresh = async (req: Request, res: Response) => {
    const result = await authService.refresh(req.body as RefreshInput);
    return sendSuccess(res, result, 'Token refreshed');
  };

  logout = async (req: Request, res: Response) => {
    const result = await authService.logout(req.body as LogoutInput);
    return sendSuccess(res, result, 'Logged out successfully');
  };

  changePassword = async (req: Request, res: Response) => {
    const result = await authService.changePassword(
      req.user!.id,
      req.body as ChangePasswordInput,
    );
    return sendSuccess(res, result, 'Password changed successfully');
  };
}

export const authController = new AuthController();
