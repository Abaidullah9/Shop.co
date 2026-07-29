import { CreateRoleDto } from "../utils/dtos/dtos/role.dto";
declare const addRole: (roleData: CreateRoleDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/role.model").IRole, {}, import("mongoose").DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllRole: () => Promise<(import("mongoose").Document<unknown, {}, import("../models/role.model").IRole, {}, import("mongoose").DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getRoleById: (_id: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/role.model").IRole, {}, import("mongoose").DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateRole: (_id: string, updateData: Partial<CreateRoleDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/role.model").IRole, {}, import("mongoose").DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteRole: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/role.model").IRole, {}, import("mongoose").DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, roleStatus: boolean) => Promise<import("mongoose").Document<unknown, {}, import("../models/role.model").IRole, {}, import("mongoose").DefaultSchemaOptions> & import("../models/role.model").IRole & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addRole: typeof addRole;
    getAllRole: typeof getAllRole;
    getRoleById: typeof getRoleById;
    updateRole: typeof updateRole;
    deleteRole: typeof deleteRole;
    updateStatus: typeof updateStatus;
};
export default _default;
//# sourceMappingURL=role.services.d.ts.map