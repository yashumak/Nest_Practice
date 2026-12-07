
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MovieDocument = HydratedDocument<Movie>;

@Schema({ timestamps: true })
export class Movie {

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  genre: string;

  @Prop({ required: true })
  language: string;

  @Prop({ required: true, min: 1 })
  durationMinutes: number;

  @Prop({ required: true })
  releaseDate: Date;

  @Prop({ required: true })
  certificate: string;

  @Prop({ required: true })
  director: string;

  @Prop({ type: [String], required: true })
  cast: string[];

  @Prop({ required: true })
  posterUrl: string;

  @Prop()
  trailerUrl?: string;

  @Prop({ required: true, min: 0, max: 10 })
  imdbRating: number;

  @Prop({ required: true, min: 0, max: 10 })
  userRating: number;

  @Prop({
    required: true,
    enum: ['upcoming', 'now_showing', 'ended'],
  })
  status: string;

  @Prop({ type: [String], required: true })
  formats: string[];

  @Prop({ type: [String], required: true })
  subtitles: string[];

  @Prop({ required: true })
  country: string;

  @Prop({ required: true })
  productionCompany: string;

  @Prop({ required: true, min: 0 })
  budget: number;

  @Prop({ required: true, min: 0 })
  boxOffice: number;
}

export const MovieSchema = SchemaFactory.createForClass(Movie);
