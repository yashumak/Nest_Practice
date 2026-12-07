
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Movie, MovieDocument } from './schemas/movie.schema';
import { CreateMovieDto } from './dto/create-movie.dto';

@Injectable()
export class MoviesService {

  constructor(
    @InjectModel(Movie.name)
    private readonly movieModel: Model<MovieDocument>,
  ) {}

  // CREATE MOVIE
  async create(createMovieDto: CreateMovieDto) {

    const movie = await this.movieModel.create(
      createMovieDto,
    );

    return {
      message: 'Movie created successfully',
      data: movie,
    };
  }

  // GET ALL MOVIES
  async findAll() {

    const movies = await this.movieModel.find().exec();

    return {
      total: movies.length,
      data: movies,
    };
  }

  // GET SINGLE MOVIE
  async findOne(id: string) {

    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid movie ID');
    }

    const movie = await this.movieModel.findById(id).exec();

    if (!movie) {
      throw new NotFoundException('Movie not found');
    }

    return movie;
  }

  // DELETE MOVIE
  async remove(id: string) {

    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid movie ID');
    }

    const movie = await this.movieModel
      .findByIdAndDelete(id)
      .exec();

    if (!movie) {
      throw new NotFoundException('Movie not found');
    }

    return {
      message: 'Movie deleted successfully',
    };
  }
}
