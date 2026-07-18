import { Request, Response } from "express";
import catchAsync from "../utils/helper/catchAsync";
import { CreateRoleDto } from "../utils/dtos/dtos/role.dto";
import roleServices from "../services/role.services";
import { MESSAGES } from "../utils/helper/constants/messages";
import { StatusCode } from "../utils/helper/constants/enum";

const addRole = catchAsync(async (req: Request, res: Response) => {
    const body: CreateRoleDto = req.body;
    const role = await roleServices.addRole(body);
    res.status(StatusCode.CREATED).json({ success: true, message: MESSAGES.ROLE_ADDED_SUCCESSFULLY, data: role });
});

const getAllRole = catchAsync(async (req: Request, res: Response) => {
    const allRoles = await roleServices.getAllRole();
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ALL_ROLES_FETCHED_SUCCESSFULLY, data: allRoles });
});

const getRoleById = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const roleById = await roleServices.getRoleById(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ROLE_FETCHED_SUCCESSFULLY, data: roleById });
});

const updateRole = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const updateData = req.body;
    const updatedRole = await roleServices.updateRole(_id as string, updateData);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ROLE_UPDATED_SUCCESSFULLY, data: updatedRole });
});

const deleteRole = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const deletedRole = await roleServices.deleteRole(_id as string);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ROLE_DELETED_SUCCESSFULLY, data: deletedRole });
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
    const { _id } = req.params;
    const { status } = req.body;
    const updatedRole = await roleServices.updateStatus(_id as string, status);
    res.status(StatusCode.OK).json({ success: true, message: MESSAGES.ROLE_STATUS_UPDATED_SUCCESSFULLY, data: updatedRole });
});

export default {
    addRole,
    getAllRole,
    getRoleById,
    updateRole,
    deleteRole,
    updateStatus
}

