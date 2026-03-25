import {
  Controller,
  Post,
  UploadedFiles,
  UseInterceptors,
  Body,
  Get,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TemplateService, Template } from './template.service';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';

@Controller('templates')
export class TemplateController {
  constructor(private readonly templateService: TemplateService) {}

  @Post('upload')
  @UseInterceptors(
    FilesInterceptor('files', 20, {
      storage: diskStorage({
        destination: (req: any, file, cb) => {
          const folder =
            req.query.folderName || req.body.folderName || 'default';

          const uploadPath = `uploads/templates/${folder}`;

          if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
          }

          cb(null, uploadPath);
        },

        filename: (req: any, file, cb) => {
          const folder =
            req.query.folderName || req.body.folderName || 'default';

          const uploadPath = `uploads/templates/${folder}`;

          if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
          }

          const existingFiles = fs.readdirSync(uploadPath);

          const numbers = existingFiles
            .map((f) => parseInt(f.split('.')[0]))
            .filter((n) => !isNaN(n));

          const nextNumber = numbers.length
            ? Math.max(...numbers) + 1
            : 1;

          cb(null, `${nextNumber}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async uploadTemplates(
    @UploadedFiles() files: Express.Multer.File[],
    @Body('folderName') bodyFolder: string,
  ): Promise<any> {
    const folderName = bodyFolder || 'default';

    try {
      if (!files || files.length === 0) {
        throw new HttpException(
          {
            success: false,
            message: 'No files uploaded',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      const data = await this.templateService.saveTemplates(
        files,
        folderName,
      );

      return {
        success: true,
        message: 'Templates uploaded successfully',
        data,
      };
    } catch (error: any) {
      // 🔥 HANDLE VALIDATION ERRORS PROPERLY
      throw new HttpException(
        {
          success: false,
          message: 'Template validation failed',
          file: error?.file || null,
          errors: Array.isArray(error?.errors)
            ? error.errors
            : [error.message || 'Unknown error'],
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get()
  getAll(): { success: boolean; data: Template[] } {
    return {
      success: true,
      data: this.templateService.getAllTemplates(),
    };
  }
}