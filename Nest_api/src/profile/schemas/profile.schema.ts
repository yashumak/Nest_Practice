import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';

export type ProfileDocument = HydratedDocument<Profile>;

@Schema({ timestamps: true, versionKey: false, collection: 'profiles' })
export class Profile {
  declare createdAt: Date;
  declare updatedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 254 })
  email: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  firstName: string;

  @Prop({ trim: true, maxlength: 80 })
  middleName?: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  lastName: string;

  @Prop({ trim: true, maxlength: 80 })
  preferredName?: string;

  @Prop({ maxlength: 10 })
  dateOfBirth?: string;

  @Prop({ trim: true, maxlength: 32 })
  phoneNumber?: string;

  @Prop({ trim: true, maxlength: 32 })
  alternatePhoneNumber?: string;

  @Prop({ trim: true, maxlength: 60 })
  gender?: string;

  @Prop({ trim: true, maxlength: 80 })
  nationality?: string;

  @Prop({ trim: true, maxlength: 120 })
  occupation?: string;

  @Prop({ trim: true, maxlength: 120 })
  company?: string;

  @Prop({ trim: true, maxlength: 160 })
  addressLine1?: string;

  @Prop({ trim: true, maxlength: 160 })
  addressLine2?: string;

  @Prop({ trim: true, maxlength: 100 })
  city?: string;

  @Prop({ trim: true, maxlength: 100 })
  stateProvince?: string;

  @Prop({ trim: true, maxlength: 20 })
  postalCode?: string;

  @Prop({ trim: true, uppercase: true, maxlength: 2 })
  country?: string;

  @Prop({ trim: true, maxlength: 120 })
  emergencyContactName?: string;

  @Prop({ trim: true, maxlength: 32 })
  emergencyContactPhone?: string;
}

export const ProfileSchema = SchemaFactory.createForClass(Profile);
