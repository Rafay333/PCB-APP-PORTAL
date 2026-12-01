import { Request, Response } from 'express';
import { asId } from '../../utils/ids';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { usersService } from './users.service';
import {
  AdminResetPasswordInput,
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
  UpdateProfileInput,
} from './users.schema';

export class UsersController {
  me = async (req: Request, res: Response) => {
    const user = await usersService.getMe(req.user!.id);
    return sendSuccess(res, user, 'Profile fetched');
  };

  updateMe = async (req: Request, res: Response) => {
    const user = await usersService.updateProfile(req.user!.id, req.body as UpdateProfileInput);
    return sendSuccess(res, user, 'Profile updated');
  };

  uploadPhoto = async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError('Profile photo is required', 400);
    }
    const relativePath = `/uploads/profiles/${req.file.filename}`;
    const user = await usersService.updateProfilePhoto(req.user!.id, relativePath);
    return sendSuccess(res, user, 'Profile photo updated');
  };

  list = async (req: Request, res: Response) => {
    const result = await usersService.listEmployees(req.user!, req.query as unknown as ListEmployeesQuery);
    return sendSuccess(res, result, 'Employees fetched');
  };

  getById = async (req: Request, res: Response) => {
    const user = await usersService.getEmployeeById(req.user!, asId(req.params.id));
    return sendSuccess(res, user, 'Employee fetched');
  };

  create = async (req: Request, res: Response) => {
    const user = await usersService.createEmployee(req.user!, req.body as CreateEmployeeInput);
    return sendSuccess(res, user, 'Employee created', 201);
  };

  update = async (req: Request, res: Response) => {
    const user = await usersService.updateEmployee(
      req.user!,
      asId(req.params.id),
      req.body as UpdateEmployeeInput,
    );
    return sendSuccess(res, user, 'Employee updated');
  };

  deactivate = async (req: Request, res: Response) => {
    const user = await usersService.deactivateEmployee(req.user!, asId(req.params.id));
    return sendSuccess(res, user, 'Employee deactivated');
  };
}

export const usersController = new UsersController();
