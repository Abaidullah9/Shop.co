import mongoose from "mongoose";
export interface IAction extends mongoose.Document{
    actionName  : string;
    actionDescription : string;
    createdAt : Date;
    updatedAt  : Date;
}
const actionSchema = new mongoose.Schema({
    actionName : {
        type : String,
        required : [true,"Action name is required"],
        unique : true,
        trim : true
     },
     actionDescription : {
        type : String,
        required : [true,"Action description is required"],
        trim : true
     }

}, {timestamps: true});
export default mongoose.model<IAction>('Action',actionSchema);