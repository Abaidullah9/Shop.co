import mongoose from 'mongoose';


export interface IRole extends mongoose.Document {
  roleName: string;
  roleAction: mongoose.Types.ObjectId[];
  roleStatus: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new mongoose.Schema<IRole>(
  {
    roleName: {
      type: String,
      required: [true, 'Please enter a role name'],
      unique: true,
      trim: true,
    },
    roleAction: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Action',
      required : true,
    }],
    roleStatus: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model<IRole>('Role', roleSchema);