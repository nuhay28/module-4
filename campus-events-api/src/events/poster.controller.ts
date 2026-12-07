import {
  BadRequestException, Controller, Get, Param, ParseIntPipe, Post, Req, Res,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth } from '@nestjs/swagger';
import { mkdirSync, unlink } from 'fs';
import { diskStorage } from 'multer';
import { join, resolve } from 'path';
import type { Response } from 'express';
import { Roles } from '../auth/roles.decorator';
import { EventsService } from './events.service';

const UPLOAD_DIR = resolve('uploads');
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const posterUpload = {
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      mkdirSync(UPLOAD_DIR, { recursive: true });
      cb(null, UPLOAD_DIR);
    },
    // Server-generated name. The original name is never used.
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, unique + EXTENSIONS[file.mimetype]);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // over 5 MB -> 413
  fileFilter: (_req: any, file: Express.Multer.File, cb: any) => {
    if (!EXTENSIONS[file.mimetype]) {
      return cb(new BadRequestException('Only JPEG and PNG are allowed'), false);
    }
    cb(null, true);
  },
};

function removeFile(name: string) {
  unlink(join(UPLOAD_DIR, name), () => undefined);
}

@ApiBearerAuth()
@Controller('events/:id/poster')
export class PosterController {
  constructor(private readonly events: EventsService) {}

  @Roles('admin', 'organizer') // a student gets 403 before the file is read
  @Post()
  @UseInterceptors(FileInterceptor('file', posterUpload))
  upload(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: any,
  ) {
    if (!file) throw new BadRequestException('A file is required');
    try {
      const result = this.events.setPoster(id, file.filename, req.user);
      if (result.oldFile) removeFile(result.oldFile); // replace old poster
      return { eventId: result.eventId, posterFile: result.posterFile };
    } catch (error) {
      removeFile(file.filename); // authorization failed: no orphan file
      throw error;
    }
  }

  @Get()
  view(@Param('id', ParseIntPipe) id: number, @Req() req: any, @Res() res: Response) {
    const name = this.events.getPosterFile(id, req.user);
    res.sendFile(join(UPLOAD_DIR, name));
  }
}