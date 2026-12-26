import type { ErrorCode, ErrorResponse } from '@choviet/contracts';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  type LoggerService,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError, notFound } from './app-error.js';

function toAppError(exception: unknown): AppError | undefined {
  if (exception instanceof AppError) return exception;
  if (!(exception instanceof HttpException) || exception.getStatus() >= 500) return undefined;
  if (exception.getStatus() === 404) return notFound();
  if (exception.getStatus() === 413) return new AppError(413, 'FILE_TOO_LARGE', 'Tệp quá lớn');
  return new AppError(
    exception.getStatus(),
    'BAD_REQUEST' satisfies ErrorCode,
    'Yêu cầu không hợp lệ',
  );
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    let error = toAppError(exception);
    if (!error) {
      this.logger.error(exception);
      error = new AppError(500, 'INTERNAL', 'Hệ thống đang gặp lỗi, vui lòng thử lại sau');
    }
    const body: ErrorResponse = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details && { details: error.details }),
      },
    };
    host.switchToHttp().getResponse<Response>().status(error.status).json(body);
  }
}
