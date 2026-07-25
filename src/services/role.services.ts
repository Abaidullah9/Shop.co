import { StatusCode } from "../utils/helper/constants/enum";
import { AppError } from "../utils/helper/AppError";
import roleModel from "../models/role.model";
import { CreateRoleDto } from "../utils/dtos/dtos/role.dto";
import { MESSAGES } from "../utils/helper/constants/messages";

const addRole = async (roleData: CreateRoleDto) => {
    const role = await roleModel.create(roleData);
    return role;
}

const getAllRole = async () => {
    const allRoles = await roleModel.find();
    return allRoles;
}

const getRoleById = async (_id: string) => {
    const roleId = await roleModel.findById(_id);
    return roleId;
}

const updateRole = async (_id: string, updateData: Partial<CreateRoleDto>) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedRole = await roleModel.findByIdAndUpdate(_id, updateData, { returnDocument: 'after' });
    if (!updatedRole) throw new AppError(MESSAGES.ROLE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedRole;
}

const deleteRole = async (_id: string) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const deletedRole = await roleModel.findByIdAndDelete(_id);
    if (!deletedRole) throw new AppError(MESSAGES.ROLE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return deletedRole;
}

const updateStatus = async (_id: string, roleStatus: boolean) => {
    if (!_id) throw new AppError(MESSAGES.MISSING_REQUIRED_FIELDS, StatusCode.BAD_REQUEST);
    
    const updatedRole = await roleModel.findByIdAndUpdate(_id, { roleStatus }, { returnDocument: 'after' });
    if (!updatedRole) throw new AppError(MESSAGES.ROLE_NOT_FOUND, StatusCode.NOT_FOUND);
    
    return updatedRole;
}

export default {
    addRole,
    getAllRole,
    getRoleById,
    updateRole,
    deleteRole,
    updateStatus
}

