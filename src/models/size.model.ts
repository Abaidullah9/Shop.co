import mongoose from "mongoose";
export interface ISize extends mongoose.Document {
    sizeName : string;
    displayOrder : number;
    sizeStatus : boolean;
    createdAt : Date;
    updatedAt : Date;
}

const sizeSchema = new mongoose.Schema({
    sizeName : {
        type : String,
        required : [true,"Size name is required"],
        unique : true,
        trim : true
    },
    displayOrder : {
        type : Number,
        default  : 0
    },
    sizeStatus : {
        type : Boolean,
        default : true,
    }
}, {timestamps: true})
export default mongoose.model<ISize>('Size',sizeSchema);
    