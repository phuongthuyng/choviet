import { Injectable, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';
import { notFound } from './app-error.js';

@Injectable()
export class UuidPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    const result = z.uuid().safeParse(value);
    if (!result.success) throw notFound();
    return result.data;
  }
}
