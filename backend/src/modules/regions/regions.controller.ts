import { Request, Response } from 'express';
import { Role } from '../../domain/enums';
import { sendSuccess } from '../../utils/apiResponse';
import { regionsService } from './regions.service';
import { CreateDistrictInput, CreateRegionInput, CreateVenueInput } from './regions.schema';
import { asId } from '../../utils/ids';

export class RegionsController {
  list = async (req: Request, res: Response) => {
    const user = req.user;
    if (user?.role === Role.REGION_ADMIN) {
      if (!user.regionId) return sendSuccess(res, [], 'Regions');
      const regions = await regionsService.list(user.regionId);
      return sendSuccess(res, regions, 'Regions');
    }
    const regions = await regionsService.list();
    return sendSuccess(res, regions, 'Regions');
  };

  create = async (req: Request, res: Response) => {
    const region = await regionsService.create(req.body as CreateRegionInput);
    return sendSuccess(res, region, 'Region created', 201);
  };

  createVenue = async (req: Request, res: Response) => {
    const venue = await regionsService.createVenue(asId(req.params.id), (req.body as CreateVenueInput).name);
    return sendSuccess(res, venue, 'Venue created', 201);
  };

  createDistrict = async (req: Request, res: Response) => {
    const district = await regionsService.createDistrict(
      asId(req.params.id),
      (req.body as CreateDistrictInput).name,
    );
    return sendSuccess(res, district, 'District created', 201);
  };
}

export const regionsController = new RegionsController();