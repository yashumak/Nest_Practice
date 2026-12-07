
import {
    IsString,
    IsNumber,
    IsArray,
    IsUrl,
    IsDateString,
    IsOptional,
    Min,
    Max,
    IsIn,
} from 'class-validator';

export class CreateMovieDto {

    // 1
    @IsString()
    title: string;

    // 2
    @IsString()
    description: string;

    // 3
    @IsString()
    genre: string;

    // 4
    @IsString()
    language: string;

    // 5
    @IsNumber()
    @Min(1)
    durationMinutes: number;

    // 6
    @IsDateString()
    releaseDate: string;

    // 7
    @IsString()
    certificate: string;

    // 8
    @IsString()
    director: string;

    // 9
    @IsArray()
    @IsString({ each: true })
    cast: string[];

    // 10
    @IsUrl()
    posterUrl: string;

    // 11
    @IsOptional()
    @IsUrl()
    trailerUrl?: string;

    // 12
    @IsNumber()
    @Min(0)
    @Max(10)
    imdbRating: number;

    // 13
    @IsNumber()
    @Min(0)
    @Max(10)
    userRating: number;

    // 14
    @IsIn(['upcoming', 'now_showing', 'ended'])
    status: string;

    // 15
    @IsArray()
    @IsString({ each: true })
    formats: string[];

    // 16
    @IsArray()
    @IsString({ each: true })
    subtitles: string[];

    // 17
    @IsString()
    country: string;

    // 18
    @IsString()
    productionCompany: string;

    // 19
    @IsNumber()
    @Min(0)
    budget: number;

    // 20
    @IsNumber()
    @Min(0)
    boxOffice: number;
}
